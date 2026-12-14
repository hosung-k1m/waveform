// prefix-order: puts what is the same in every run (run hints, skill content) at the front of the messages after the
// system prompt, and what differs per run (task, runtime context, workspace preview) behind it, so the provider's
// prefix cache, which is shared across runs, can hit on the front. It also replaces the home directory in a skill's
// base-directory line with `~`, which makes the skill block byte-identical across runs.
//
// Hooks agent/pre-step. dsh persists the messages a pre-step returns in the order returned, so ordering them on the
// agent's first step fixes the order in every later request; a request is never rewritten after the fact.
//
// The pre-step listener has to run after every plugin that injects messages. Cordis loads plugins in the order their
// injected services become available, not in patch order, so registering here would not be late enough. It is
// registered instead when the first message reaches an agent's inbox, after every plugin's `apply`, and prepended
// there, which makes it the outermost listener.
import type { Context } from '@deepseek-ai/cordis'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import type { UserMessage } from '@deepseek-ai/dsh-llm'
import { appendFileSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname } from 'node:path'
import { classify, orderMessages, parseConfig, stabilizeMessage, statsLine } from './core.ts'
import type { Message } from './core.ts'

export const name = 'token-opt-prefix-order'
export const inject = ['agents']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  mkdirSync(dirname(config.statsFile), { recursive: true })
  const decided = new WeakSet<Agent>()

  const preStep = async ({ agent, turn, step }: { agent: Agent; turn: number; step: number }, next: () => Promise<PreStepDecision>): Promise<PreStepDecision> => {
    const decision = await next()
    if (decision.kind === 'reject') return decision
    if (decided.has(agent)) {
      appendFileSync(config.statsFile, statsLine({ event: 'step', turn, step, applied: 'persisted' }))
      return decision
    }
    decided.add(agent)
    let baseDirectoriesRewritten = 0
    const stabilized = decision.messages.map(message => {
      if (classify(message as unknown as Message) !== 'skill') return message
      const result = stabilizeMessage(message as unknown as Message, homedir())
      if (result.rewritten) baseDirectoriesRewritten++
      return result.message as unknown as UserMessage
    })
    const ordered = orderMessages(stabilized as unknown as Message[])
    appendFileSync(config.statsFile, statsLine({
      event: 'step', turn, step, applied: 'ordered', order: ordered.kinds, moved: ordered.moved, baseDirectoriesRewritten,
    }))
    return { ...decision, messages: ordered.messages as unknown as UserMessage[] }
  }

  let registered = false
  ctx.on('agent/inbox/inserted', () => {
    if (registered) return
    registered = true
    ctx.on('agent/pre-step', preStep, { prepend: true })
  })
}
