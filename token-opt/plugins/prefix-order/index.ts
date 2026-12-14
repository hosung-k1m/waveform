// prefix-order: puts what is the same in every run (run hints, skill content) at the front of the messages after the
// system prompt, and what differs per run (task, runtime context, workspace preview) behind it, so the provider's
// prefix cache, which is shared across runs, can hit on the front. It also replaces the home directory in a skill's
// base-directory line with `~`, which makes the skill block byte-identical across runs.
//
// Hooks agent/pre-step. dsh persists the messages a pre-step returns in the order returned, so ordering them on the
// agent's first step fixes the order in every later request; a request is never rewritten after the fact. The listener
// is registered once the first message reaches an agent's inbox, to run outside every plugin that injects messages (see
// the README's "Listener order").
import type { Context } from '@deepseek-ai/cordis'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import type { UserMessage } from '@deepseek-ai/dsh-llm'
import { homedir } from 'node:os'
import { statsWriter } from '../../shared/stats.ts'
import { classify, orderMessages, parseConfig, stabilizeMessage } from './core.ts'
import type { Message } from './core.ts'

export const name = 'token-opt-prefix-order'
export const inject = ['agents']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  const stat = statsWriter('prefix-order', config.statsFile)
  const decided = new WeakSet<Agent>()

  const preStep = async ({ agent }: { agent: Agent }, next: () => Promise<PreStepDecision>): Promise<PreStepDecision> => {
    const decision = await next()
    if (decision.kind === 'reject' || decided.has(agent)) return decision
    decided.add(agent)
    let baseDirectoriesRewritten = 0
    const stabilized = decision.messages.map(message => {
      if (classify(message as unknown as Message) !== 'skill') return message
      const result = stabilizeMessage(message as unknown as Message, homedir())
      if (result.rewritten) baseDirectoriesRewritten++
      return result.message as unknown as UserMessage
    })
    const ordered = orderMessages(stabilized as unknown as Message[])
    stat({ event: 'ordered', order: ordered.kinds, moved: ordered.moved, baseDirectoriesRewritten })
    return { ...decision, messages: ordered.messages as unknown as UserMessage[] }
  }

  ctx.once('agent/inbox/inserted', () => {
    ctx.on('agent/pre-step', preStep, { prepend: true })
  })
}
