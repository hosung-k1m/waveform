// Injecting a user message into an agent's first model request, the way run-hints and workspace-preview do.
import type { Context } from '@deepseek-ai/cordis'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import type { UserMessage } from '@deepseek-ai/dsh-llm'
import { randomUUID } from 'node:crypto'

/** A message to inject: its role, content and source, given an id. */
export function injectedMessage(injection: object): UserMessage {
  return { id: randomUUID(), ...injection } as unknown as UserMessage
}

/**
 * On an agent's first step, appends the messages `build` returns after the step's messages. dsh persists what a pre-step
 * returns, so every later request repeats them byte for byte, and `build` runs once per agent. The listener is
 * prepended, so it runs outside the listeners that add the messages it appends to (see the README's "Listener order").
 */
export function appendOnFirstStep(ctx: Context, build: (step: { agent: Agent; signal: AbortSignal }) => Promise<readonly UserMessage[]> | readonly UserMessage[]): void {
  const decided = new WeakSet<Agent>()
  ctx.on('agent/pre-step', async ({ agent, signal }, next): Promise<PreStepDecision> => {
    const decision = await next()
    if (decision.kind === 'reject' || decided.has(agent)) return decision
    decided.add(agent)
    return { ...decision, messages: [...decision.messages, ...await build({ agent, signal })] }
  }, { prepend: true })
}
