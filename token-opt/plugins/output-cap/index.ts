// output-cap: caps a long successful bash result to its first and last lines plus a seeded sample of the middle. bash
// keeps only the last 64000 bytes of a command's output and, past that, spills the whole stream to a file and ends the
// text with `[output truncated; full output: <path>]`; that note is kept verbatim. Between the cap and 64000 bytes no
// full copy exists, so the full output is written to `.output-cap/<callId>.txt` in the working directory and one line
// tells the model it can read or grep it. Hooks tools/post-execute and rewrites only the result being inserted.
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision } from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-fs'
import type {} from '@deepseek-ai/dsh-working-directory'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { capOutput, parseConfig, statsLine } from './core.ts'

export const name = 'token-opt-output-cap'
export const inject = ['tools', 'workingDirectory']

const DIRECTORY = '.output-cap'

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  mkdirSync(dirname(config.statsFile), { recursive: true })

  ctx.on('tools/post-execute', async (exec, result, next): Promise<PostToolDecision> => {
    const decision = await next()
    // Only a successful, model-facing result; nested PTC calls never reach the model directly.
    if (decision.kind !== 'accept' || Object.hasOwn(decision, 'value') || exec.parent !== undefined || result.isError || exec.name !== 'bash') return decision
    const content = decision.content ?? result.content
    if (content.length === 0 || !content.every(block => block.type === 'text')) return decision
    const text = content.map(block => block.type === 'text' ? block.text : '').join('')

    const start = performance.now()
    const capped = capOutput(text, config)
    if (capped === undefined) return decision
    let newText = capped.text
    if (!capped.hasFullOutput) {
      const agent = exec.agent
      if (agent === undefined) throw new Error(`output-cap: no agent for ${exec.name} ${exec.callId}`)
      const relative = join(DIRECTORY, `${exec.callId.replaceAll(/[^A-Za-z0-9._-]/g, '_')}.txt`)
      const cwd = await ctx.workingDirectory.ensure(agent, exec.signal)
      mkdirSync(join(cwd, DIRECTORY), { recursive: true })
      writeFileSync(join(cwd, relative), text)
      newText += `\n[full output saved to ${relative}; grep or read it for the omitted lines]`
    }
    const micros = Math.round((performance.now() - start) * 1000)
    appendFileSync(config.statsFile, statsLine({
      callId: exec.callId, chars: text.length, newChars: newText.length, lines: capped.lines, keptLines: capped.keptLines, micros,
    }))
    return { kind: 'accept', content: [{ type: 'text', text: newText }], ...decision.additionalContexts === undefined ? {} : { additionalContexts: decision.additionalContexts } }
  })
}
