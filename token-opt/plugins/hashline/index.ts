// hashline: tags read output with per-line content hashes (N#hash: text) and adds `hashline_edit`, which replaces line
// ranges named by those references and verifies the hashes before writing.
//
// Seam for tagging: `tools/post-execute` on `read`, like spill-policy. It rewrites only the model-facing content, so
// dsh's read tool, its observation recording (fs/observed) and its UI card (built from meta) stay untouched. Replacing
// the read tool instead would fork its sandbox/observation logic.
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision, ToolDefinition, ToolExecution, ToolRunContext } from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-fs'
import type {} from '@deepseek-ai/dsh-working-directory'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, isAbsolute } from 'node:path'
import { applyEdits, parseEditArgs, renderStaleError, tagReadOutput } from './core.ts'
import type { HashChars } from './core.ts'

export const name = 'token-opt-hashline'
export const inject = ['tools', 'fs', 'workingDirectory']

interface Config { hashChars: HashChars; statsFile: string; hideEdit: boolean }

const DESCRIPTION = 'Edit an existing UTF-8 text file by replacing line ranges, using the N#hash references that `read` prints '
  + '(each line is shown as `N#hash: text`). Each edit gives start and end references copied from the read output, as {line: N, hash: "hash"}, '
  + 'and new_text, which replaces lines start..end inclusive (empty string deletes them; to insert, replace a line with itself plus the new lines). '
  + 'new_text holds the replacement lines without N#hash prefixes. Edits in one call must not overlap; they are applied together, '
  + 'and if any hash no longer matches the file nothing is written and the error shows the current tagged lines so you can retry without reading again.'

const REF_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['line', 'hash'],
  properties: { line: { type: 'integer', minimum: 1 }, hash: { type: 'string' } },
}

function validate(config: Config): Config {
  if (typeof config !== 'object' || config === null) throw new Error('token-opt-hashline: config is required')
  const { hashChars, statsFile, hideEdit } = config as Partial<Config>
  if (hashChars !== 2 && hashChars !== 3) throw new Error(`token-opt-hashline: hashChars must be 2 or 3 (got ${String(hashChars)})`)
  if (typeof statsFile !== 'string' || !isAbsolute(statsFile)) throw new Error(`token-opt-hashline: statsFile must be an absolute path (got ${String(statsFile)})`)
  if (typeof hideEdit !== 'boolean') throw new Error(`token-opt-hashline: hideEdit must be true or false (got ${String(hideEdit)})`)
  return { hashChars, statsFile, hideEdit }
}

export function apply(ctx: Context, rawConfig: Config): void {
  const { hashChars, statsFile, hideEdit } = validate(rawConfig)
  mkdirSync(dirname(statsFile), { recursive: true })
  const stat = (record: Record<string, unknown>): void => {
    appendFileSync(statsFile, `${JSON.stringify({ plugin: 'hashline', ...record })}\n`)
  }

  ctx.on('tools/post-execute', async (exec: ToolExecution, result, next): Promise<PostToolDecision> => {
    const decision = await next()
    if (exec.name !== 'read' || result.isError || decision.kind !== 'accept' || Object.hasOwn(decision, 'value')) return decision
    const started = performance.now()
    const content = decision.content ?? result.content
    const [only] = content
    if (content.length !== 1 || only?.type !== 'text') throw new Error('hashline: read result is not a single text block')
    const tagged = tagReadOutput(only.text, hashChars)
    stat({ event: 'read', lines: tagged.lines, addedChars: tagged.addedChars, originalChars: only.text.length, micros: Math.round((performance.now() - started) * 1000) })
    return {
      kind: 'accept', content: [{ type: 'text', text: tagged.text }],
      ...decision.additionalContexts === undefined ? {} : { additionalContexts: decision.additionalContexts },
    }
  })

  const tool: ToolDefinition = {
    name: 'hashline_edit',
    description: DESCRIPTION,
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['file_path', 'edits'],
      properties: {
        file_path: { type: 'string', description: 'Path to edit, as given to read.' },
        edits: {
          type: 'array',
          minItems: 1,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['start', 'end', 'new_text'],
            properties: {
              start: { ...REF_SCHEMA, description: 'First line to replace, from the read output.' },
              end: { ...REF_SCHEMA, description: 'Last line to replace (same as start for one line).' },
              new_text: { type: 'string', description: 'Replacement lines, without N#hash prefixes. Empty string deletes the range.' },
            },
          },
        },
      },
    },
    output: {
      schema: { type: 'object', additionalProperties: false, required: ['path', 'applied'], properties: { path: { type: 'string' }, applied: { type: 'integer' } } },
      render: (_args, value) => {
        const { path, applied } = value as { path: string; applied: number }
        return [{ type: 'text', text: `The file ${path} has been updated: ${applied} edit${applied === 1 ? '' : 's'} applied.` }]
      },
    },
    async execute(args: unknown, exec: ToolRunContext) {
      const started = performance.now()
      const input = parseEditArgs(args, hashChars)
      // Same access rules as dsh's edit: resolved in the session's directory, and the fs/write-intent slot (the
      // observation policy) refuses a file this session has not read or that changed since it was read.
      const cwd = exec.agent === undefined ? undefined : await ctx.workingDirectory.ensure(exec.agent, exec.signal)
      const target = await ctx.fs.resolve(input.filePath, { ...cwd !== undefined ? { cwd } : {}, signal: exec.signal })
      const before = await ctx.fs.readText(target, exec.signal)
      const outcome = applyEdits(before, input.edits, input.filePath, hashChars)
      const requestChars = JSON.stringify(args).length
      if (outcome.kind === 'stale') {
        stat({ event: 'hashline_edit', edits: input.edits.length, applied: 0, mismatches: outcome.mismatches.length, requestChars, micros: Math.round((performance.now() - started) * 1000) })
        throw new Error(renderStaleError(target.displayPath, outcome.mismatches, outcome.fresh))
      }
      const intent = await ctx.waterfall('fs/write-intent', target, exec, () => undefined)
      const written = await ctx.fs.writeText(target, outcome.content, intent, exec.signal)
      ctx.emit('fs/observed', target, { kind: 'present', version: written.version }, exec)
      stat({
        event: 'hashline_edit', edits: input.edits.length, applied: outcome.applied, mismatches: 0, requestChars,
        baselineRequestChars: outcome.baselineRequestChars, oldStringChars: outcome.oldStringChars, newTextChars: outcome.newStringChars,
        micros: Math.round((performance.now() - started) * 1000),
      })
      return { path: ctx.fs.processPath(target), applied: outcome.applied }
    },
  }
  ctx.tools.register(tool)

  if (hideEdit) {
    // restrict() needs an agent scope, so the built-in edit is denied on each agent as it is created.
    ctx.on('agent/created', ({ agent }) => {
      agent.ctx.tools.restrict({ deny: ['edit'] })
      return undefined
    })
  }
}
