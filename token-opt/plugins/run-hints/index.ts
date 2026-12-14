// run-hints: one user message of fixed hints on an agent's first step. It comes after the system prompt and the tools,
// which stay untouched, so the cache-shared request prefix is the same with or without it.
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-agent'
import { appendOnFirstStep, injectedMessage } from '../../shared/inject.ts'
import { statsWriter } from '../../shared/stats.ts'
import { injectionFor, parseConfig } from './core.ts'

export const name = 'token-opt-run-hints'
export const inject = ['agents']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  const stat = statsWriter('run-hints', config.statsFile)

  appendOnFirstStep(ctx, () => {
    const injection = injectionFor(config.hints)
    stat({ event: 'injected', chars: injection.content[0].text.length })
    return [injectedMessage(injection)]
  })
}
