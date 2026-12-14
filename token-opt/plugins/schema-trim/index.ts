// schema-trim: drops escalation-only parameters (sandbox_permissions, justification) from the tool schemas sent to the
// model, but only while the agent's approval policy is `never`, when escalation is impossible. The tools' own input
// validation is untouched, so a model that still passes them breaks nothing.
//
// A parameter the tool's own schema requires (bash's `description`) is a different matter: the tool validates its
// arguments against its registered schema, not the trimmed one, so a model that never saw the parameter would fail every
// call. A tools/execute listener therefore fills such a dropped, required string parameter with a fixed value when the
// call omits it. No hook is meant to change arguments (tools/pre-execute cannot, and tools/execute wrappers may change
// only the signal), so the listener replaces `exec.arguments` on the live execution object; a dsh change that freezes
// or copies the object makes the e2e test fail loudly.
//
// Seam: the `system-prompt/assemble` waterfall cannot change tools (assemble() restores its own `tools` after the
// waterfall) and tool providers can only add, so this wraps SystemPrompt.assemble on the service instance and rewrites
// the returned assembly's tools. The registry's definitions are untouched (assemble already hands out clones).
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type {} from '@deepseek-ai/dsh-user-approval'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, isAbsolute } from 'node:path'
import { fillDropped, trimSchema, validateDropParams } from './core.ts'

export const name = 'token-opt-schema-trim'
export const inject = ['systemPrompt', 'approval', 'tools']

export interface PluginConfig {
  /** Parameter names to remove from every tool schema. */
  dropParams: string[]
  /** Absolute path of the JSONL file this plugin appends one line per trimmed tool to. */
  statsFile: string
}

export function apply(ctx: Context, config: PluginConfig): void {
  if (typeof config?.statsFile !== 'string' || !isAbsolute(config.statsFile)) throw new Error(`schema-trim: statsFile must be an absolute path, got ${JSON.stringify(config?.statsFile)}`)
  const dropParams = validateDropParams(config.dropParams)
  mkdirSync(dirname(config.statsFile), { recursive: true })
  const reported = new Set<string>()
  const approval = ctx.approval
  const systemPrompt = ctx.systemPrompt
  const original = systemPrompt.assemble

  // The policy in effect: the session's override, else the service's configured default (mirrors the approval service).
  const never = (session: Parameters<typeof approval.overrideOf>[0]): boolean => (approval.overrideOf(session) ?? approval.config.policy) === 'never'

  systemPrompt.assemble = async function (this: typeof systemPrompt, context = {}) {
    const assembly = await original.call(this, context)
    // A bare assemble() (diagnostics) has no session, hence no policy to read: leave it as is.
    if (context.agent === undefined || !never(context.agent.session)) return assembly
    const tools = assembly.tools.map((tool) => {
      const trimmed = trimSchema(tool, dropParams)
      if (trimmed.dropped.length > 0 && !reported.has(tool.name)) {
        reported.add(tool.name)
        appendFileSync(config.statsFile, `${JSON.stringify({ plugin: 'schema-trim', event: 'trim', tool: tool.name, dropped: trimmed.dropped, savedChars: trimmed.savedChars })}\n`)
      }
      return trimmed.schema
    })
    return { ...assembly, tools }
  }
  ctx.effect(() => () => { systemPrompt.assemble = original })

  ctx.on('tools/execute', async (exec, next) => {
    const session = exec.agent?.session
    const parameters = ctx.tools.get(exec.name, exec.agent)?.parameters
    if (session !== undefined && parameters !== undefined && never(session)) {
      const filled = fillDropped(exec.arguments, parameters, dropParams)
      if (filled !== undefined) (exec as { arguments: unknown }).arguments = Object.freeze(filled)
    }
    return next()
  })
}
