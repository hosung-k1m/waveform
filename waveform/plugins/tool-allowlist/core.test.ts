import { describe, expect, it } from 'vitest'
import { parseConfig, plan, sectionsToDrop } from './core.ts'

const ok = { allow: ['bash', 'read'], statsFile: '/x/stats.jsonl' }

describe('parseConfig', () => {
  it('accepts a valid config', () => {
    expect(parseConfig(ok)).toEqual(ok)
  })
  it.each([
    [{ ...ok, allow: [] }],
    [{ ...ok, allow: ['bash', 'bash'] }],
    [{ ...ok, allow: [1] }],
    [{ ...ok, statsFile: 'rel' }],
    [{ ...ok, k: 3 }],
    [undefined],
  ])('rejects %j', (config) => {
    expect(() => parseConfig(config)).toThrow(/tool-allowlist/)
  })
})

describe('plan', () => {
  const registered = ['bash', 'read', 'write', 'grep', 'job_list', 'job_output', 'job_kill']
  it('denies everything not allowed and drops sections whose tools are all denied', () => {
    const decided = plan(registered, ['bash', 'read'])
    expect(decided.allowed).toEqual(['bash', 'read'])
    expect(decided.denied).toEqual(['write', 'grep', 'job_list', 'job_output', 'job_kill'])
    expect(new Set(decided.droppedSections)).toEqual(new Set(['tool:jobs', 'tool:grep', 'tool:write']))
  })
  it('keeps a section when one of its tools is allowed', () => {
    expect(plan(registered, ['bash', 'job_list']).droppedSections).not.toContain('tool:jobs')
  })
  it('throws on an allowed name that is not registered', () => {
    expect(() => plan(registered, ['bash', 'nope'])).toThrow(/not registered.*nope/)
  })
})

describe('sectionsToDrop', () => {
  const registered = new Set(['bash', 'read', 'job_list', 'job_output', 'job_kill', 'get_goal', 'web_fetch'])
  it('drops a section only when none of its registered tools is offered', () => {
    expect(sectionsToDrop(registered, new Set(['bash', 'job_list']))).toEqual(['tool:goal', 'tool:web_fetch', 'tool:read'])
    expect(sectionsToDrop(registered, registered)).toEqual([])
  })
})
