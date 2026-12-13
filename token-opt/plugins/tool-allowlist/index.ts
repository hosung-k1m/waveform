// tool-allowlist: offers the model exactly the configured tools, the same list for every run, so the tools and the
// system prompt stay one cache-shared prefix. Tools not allowed are denied before the first request, and the
// system-prompt sections whose tools are all denied are dropped.
import type { Context } from '@deepseek-ai/cordis'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type {} from '@deepseek-ai/dsh-tools'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { parseConfig, plan } from './core.ts'
import type { Plan } from './core.ts'

export const name = 'token-opt-tool-allowlist'
export const inject = ['tools', 'systemPrompt']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  mkdirSync(dirname(config.statsFile), { recursive: true })
  const plans = new Map<Agent, Plan>()
  const failures = new Map<Agent, Error>()

  ctx.on('agent/inbox/inserted', ({ agent }) => {
    if (plans.has(agent)) return
    let decided: Plan
    try {
      decided = plan(ctx.tools.schemas(agent).map(schema => schema.name), config.allow)
    } catch (error) {
      // An emit listener's throw is swallowed by dsh, so the failure is rethrown from the pre-step below.
      failures.set(agent, error as Error)
      plans.set(agent, { allowed: [], denied: [], droppedSections: [] })
      return
    }
    plans.set(agent, decided)
    if (decided.denied.length > 0) agent.ctx.tools.restrict({ deny: decided.denied })
    appendFileSync(config.statsFile, `${JSON.stringify({ plugin: 'tool-allowlist', event: 'allowlist', allowed: decided.allowed, denied: decided.denied, droppedSections: decided.droppedSections })}\n`)
  })

  ctx.on('agent/pre-step', ({ agent }, next): Promise<PreStepDecision> => {
    const failure = failures.get(agent)
    if (failure !== undefined) throw failure
    return next()
  }, { prepend: true })

  // Guidance for tools that are not offered goes with them.
  ctx.on('system-prompt/assemble', async (_assembly, { agent }, next) => {
    const assembly = await next()
    const decided = agent === undefined ? undefined : plans.get(agent)
    if (decided === undefined) return assembly
    const drop = new Set(decided.droppedSections)
    return { ...assembly, sections: assembly.sections.filter(section => !drop.has(section.name)) }
  })
}
