// What the tools/post-execute plugins share: recognising a result that reaches the model as text, rewriting it, and
// keeping per-session state.
import type { Agent } from '@deepseek-ai/dsh-agent'
import type { PostToolDecision, ToolExecution, ToolExecutionResult } from '@deepseek-ai/dsh-tools'

export type Accepted = Extract<PostToolDecision, { kind: 'accept' }>

/** Whether the decision is a successful result of a call the model made itself; nested PTC calls never reach the model directly. */
export function isModelFacing(exec: ToolExecution, result: Readonly<ToolExecutionResult>, decision: PostToolDecision): decision is Accepted {
  return decision.kind === 'accept' && !Object.hasOwn(decision, 'value') && exec.parent === undefined && !result.isError
}

/** The result's text when it is made of text blocks only, else undefined. */
export function resultText(result: Readonly<ToolExecutionResult>, decision: Accepted): string | undefined {
  const content = decision.content ?? result.content
  if (content.length === 0 || !content.every(block => block.type === 'text')) return undefined
  return content.map(block => block.type === 'text' ? block.text : '').join('')
}

/** The decision with its content replaced by one text block; the additional contexts are kept. */
export function withText(decision: Accepted, text: string): PostToolDecision {
  return { kind: 'accept', content: [{ type: 'text', text }], ...decision.additionalContexts === undefined ? {} : { additionalContexts: decision.additionalContexts } }
}

/** A lookup of one `make`-created value per session, held weakly so it goes with the session. */
export function perSession<T>(plugin: string, make: (session: Agent['session']) => T): (exec: ToolExecution) => T {
  const states = new WeakMap<Agent['session'], T>()
  return exec => {
    const session = exec.agent?.session
    if (session === undefined) throw new Error(`${plugin}: no session for ${exec.name} ${exec.callId}`)
    let state = states.get(session)
    if (state === undefined) {
      state = make(session)
      states.set(session, state)
    }
    return state
  }
}
