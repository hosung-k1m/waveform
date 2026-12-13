import { describe, expect, it } from 'vitest'
import { injectionFor, parseConfig, repeatedSkillCall, selectPreload, statsLine, withInjections, withoutCatalog } from './core.ts'

const skill = (name: string, modelInvocable = true) => ({ name, modelInvocable })

describe('selectPreload', () => {
  it('preloads every model-invocable skill when the catalog fits', () => {
    expect(selectPreload([skill('a'), skill('b')], 2)).toEqual(['a', 'b'])
  })
  it('skips preloading when the catalog is larger than maxSkills', () => {
    expect(selectPreload([skill('a'), skill('b')], 1)).toBeUndefined()
  })
  it('counts only skills the model may load', () => {
    expect(selectPreload([skill('a'), skill('hidden', false)], 1)).toEqual(['a'])
  })
  it('preloads nothing from an empty catalog', () => {
    expect(selectPreload([], 3)).toEqual([])
  })
})

describe('injectionFor', () => {
  it('has the shape of dsh direct invocation', () => {
    expect(injectionFor('x', '<skill_content name="x">\nbody\n</skill_content>')).toEqual({
      role: 'user',
      content: [{ type: 'text', text: '<skill_content name="x">\nbody\n</skill_content>' }],
      source: { kind: 'skill-invocation', name: 'x', form: 'instructions' },
    })
  })
})

describe('withInjections', () => {
  it('appends after the messages and leaves them untouched', () => {
    const prompt = Object.freeze({ role: 'user', content: [{ type: 'text', text: 'task' }] })
    const messages = Object.freeze([prompt])
    const injection = injectionFor('x', 'y')
    const out = withInjections<object>(messages, [injection])
    expect(out).toEqual([prompt, injection])
    expect(out[0]).toBe(prompt)
    expect(messages).toHaveLength(1)
  })
})

describe('parseConfig', () => {
  it('accepts a valid config', () => {
    expect(parseConfig({ maxSkills: 1, dropCatalog: true, statsFile: '/a/b.jsonl' })).toEqual({ maxSkills: 1, dropCatalog: true, statsFile: '/a/b.jsonl' })
  })
  it('rejects a missing or non-boolean dropCatalog', () => {
    expect(() => parseConfig({ maxSkills: 1, statsFile: '/a' })).toThrow('dropCatalog')
    expect(() => parseConfig({ maxSkills: 1, dropCatalog: 'yes', statsFile: '/a' })).toThrow('dropCatalog')
  })
  it('rejects a missing maxSkills', () => {
    expect(() => parseConfig({ dropCatalog: false, statsFile: '/a' })).toThrow('maxSkills')
  })
  it('rejects a relative statsFile', () => {
    expect(() => parseConfig({ maxSkills: 1, dropCatalog: false, statsFile: 'a.jsonl' })).toThrow('statsFile')
  })
})

describe('repeatedSkillCall', () => {
  const preloaded = new Set(['x'])
  it('names a skill call for a preloaded skill', () => {
    expect(repeatedSkillCall({ name: 'skill', arguments: '{"name":"x"}' }, preloaded)).toBe('x')
  })
  it('ignores other skills and other tools', () => {
    expect(repeatedSkillCall({ name: 'skill', arguments: '{"name":"y"}' }, preloaded)).toBeUndefined()
    expect(repeatedSkillCall({ name: 'read', arguments: '{"name":"x"}' }, preloaded)).toBeUndefined()
  })
})

describe('statsLine', () => {
  it('is one JSON line tagged with the plugin', () => {
    expect(JSON.parse(statsLine({ event: 'preloaded', chars: 5 }))).toEqual({ plugin: 'skill-preload', event: 'preloaded', chars: 5 })
    expect(statsLine({}).endsWith('\n')).toBe(true)
  })
})

describe('withoutCatalog', () => {
  it('removes only skill-catalog messages', () => {
    const task = { source: { kind: 'user' } }
    const catalog = { source: { kind: 'skill-catalog' } }
    const injected = { source: { kind: 'skill-invocation' } }
    expect(withoutCatalog([task, catalog, injected])).toEqual([task, injected])
  })
})
