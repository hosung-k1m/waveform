import type { PostToolDecision, ToolExecution, ToolExecutionResult } from '@deepseek-ai/dsh-tools'
import { describe, expect, it } from 'vitest'
import { isModelFacing, perSession, resultText, withText } from './result.ts'
import type { Accepted } from './result.ts'

const exec = (overrides: object = {}) => ({ name: 'bash', callId: 'c1', agent: { session: {} }, ...overrides }) as unknown as ToolExecution
const result = (content: unknown[], isError = false) => ({ content, isError }) as unknown as Readonly<ToolExecutionResult>
const accept: PostToolDecision = { kind: 'accept' }

describe('isModelFacing', () => {
  it('accepts a successful result of a call the model made', () => {
    expect(isModelFacing(exec(), result([]), accept)).toBe(true)
  })
  it('rejects an error result, a nested call, a value decision and a block', () => {
    expect(isModelFacing(exec(), result([], true), accept)).toBe(false)
    expect(isModelFacing(exec({ parent: {} }), result([]), accept)).toBe(false)
    expect(isModelFacing(exec(), result([]), { kind: 'accept', value: 1 })).toBe(false)
    expect(isModelFacing(exec(), result([]), { kind: 'block', feedback: [] })).toBe(false)
  })
})

describe('resultText', () => {
  const text = (value: string) => ({ type: 'text', text: value })
  it('joins text blocks, preferring the decision content', () => {
    expect(resultText(result([text('a'), text('b')]), accept as Accepted)).toBe('ab')
    expect(resultText(result([text('a')]), { kind: 'accept', content: [text('x') as never] })).toBe('x')
  })
  it('is undefined for no content or a non-text block', () => {
    expect(resultText(result([]), accept as Accepted)).toBeUndefined()
    expect(resultText(result([text('a'), { type: 'image' }]), accept as Accepted)).toBeUndefined()
  })
})

describe('withText', () => {
  it('replaces the content and keeps the additional contexts', () => {
    expect(withText({ kind: 'accept' }, 't')).toEqual({ kind: 'accept', content: [{ type: 'text', text: 't' }] })
    const contexts = [{ id: 'm' }] as never
    expect(withText({ kind: 'accept', additionalContexts: contexts }, 't')).toEqual({ kind: 'accept', content: [{ type: 'text', text: 't' }], additionalContexts: contexts })
  })
})

describe('perSession', () => {
  it('makes one value per session and reuses it', () => {
    let made = 0
    const stateOf = perSession('demo', () => ({ n: ++made }))
    const first = exec()
    const second = exec()
    expect(stateOf(first)).toBe(stateOf(first))
    expect(stateOf(second)).not.toBe(stateOf(first))
    expect(made).toBe(2)
  })
  it('throws, naming the plugin and call, when the execution has no session', () => {
    expect(() => perSession('demo', () => 1)(exec({ agent: undefined }))).toThrow('demo: no session for bash c1')
  })
})
