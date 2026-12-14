// path-relativize: makes the absolute working-directory prefix in a new `read`, `write`, `read_image` or `edit` result
// relative (`<path>out.csv</path>` instead of `<path>/abs/run/workspace/out.csv</path>`). Hooks tools/post-execute and
// rewrites only the result being inserted, never earlier history, so the provider's prefix cache over earlier messages
// stays valid. The tools resolve a relative path against the working directory, so the model can use the path it sees.
import type { Context } from '@deepseek-ai/cordis'
import type { PostToolDecision } from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-fs'
import type {} from '@deepseek-ai/dsh-working-directory'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { parseConfig, relativizeText, statsLine, TOOLS } from './core.ts'

export const name = 'token-opt-path-relativize'
export const inject = ['tools', 'fs', 'workingDirectory']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  mkdirSync(dirname(config.statsFile), { recursive: true })

  ctx.on('tools/post-execute', async (exec, result, next): Promise<PostToolDecision> => {
    const decision = await next()
    // Only a successful, model-facing result; nested PTC calls never reach the model directly.
    if (decision.kind !== 'accept' || Object.hasOwn(decision, 'value') || exec.parent !== undefined || result.isError) return decision
    if (!(TOOLS as readonly string[]).includes(exec.name)) return decision
    const agent = exec.agent
    if (agent === undefined) throw new Error(`path-relativize: no agent for ${exec.name} ${exec.callId}`)
    // The root is spelled the way the tools spell the paths they print.
    const cwd = await ctx.workingDirectory.ensure(agent, exec.signal)
    const root = ctx.fs.processPath(await ctx.fs.resolve('.', { cwd, signal: exec.signal }))

    const content = decision.content ?? result.content
    let before = 0
    let after = 0
    const rewritten = content.map(block => {
      if (block.type !== 'text') return block
      const text = relativizeText(exec.name, block.text, root)
      if (text === block.text) return block
      before += block.text.length
      after += text.length
      return { ...block, text }
    })
    if (before === 0) return decision
    appendFileSync(config.statsFile, statsLine({ event: 'rewritten', callId: exec.callId, tool: exec.name, charsBefore: before, charsAfter: after }))
    return { kind: 'accept', content: rewritten, ...decision.additionalContexts === undefined ? {} : { additionalContexts: decision.additionalContexts } }
  })
}
