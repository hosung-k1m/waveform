// run-hints: one user message of fixed hints on an agent's first step. It comes after the system prompt and the tools,
// which stay untouched, so the cache-shared request prefix is the same with or without it.
import type { Context } from '@deepseek-ai/cordis'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import type { UserMessage } from '@deepseek-ai/dsh-llm'
import { randomUUID } from 'node:crypto'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { injectionFor, parseConfig } from './core.ts'

export const name = 'token-opt-run-hints'
export const inject = ['agents']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  mkdirSync(dirname(config.statsFile), { recursive: true })
  const decided = new WeakSet<Agent>()

  // Prepended like skill-preload's listener: both await next() and then append to the messages, so neither swallows
  // the other; the one loaded last runs outermost and appends last.
  ctx.on('agent/pre-step', async ({ agent }, next): Promise<PreStepDecision> => {
    const decision = await next()
    if (decision.kind === 'reject' || decided.has(agent)) return decision
    decided.add(agent)
    const injection = injectionFor(config.hints)
    appendFileSync(config.statsFile, `${JSON.stringify({ plugin: 'run-hints', event: 'injected', chars: injection.content[0].text.length })}\n`)
    return { ...decision, messages: [...decision.messages, { id: randomUUID(), ...injection } as unknown as UserMessage] }
  }, { prepend: true })
}
