import { describe, expect, it } from 'vitest'
import { classify, orderMessages, parseConfig, stabilizeBaseDirectory, stabilizeMessage, statsLine } from './core.ts'
import type { Message } from './core.ts'

const msg = (kind: string, text: string, name?: string): Message => ({ source: name === undefined ? { kind } : { kind, name }, content: [{ type: 'text', text }] })
const task = msg('user-input', 'task')
const context = msg('runtime-context', 'cwd')
const hints = msg('run-hints', 'hints')
const skill = msg('skill-invocation', 'skill', 'evaluate-access')
const preview = msg('skill-invocation', 'preview', 'workspace-preview')

describe('parseConfig', () => {
  it('accepts an absolute statsFile', () => {
    expect(parseConfig({ statsFile: '/s.jsonl' })).toEqual({ statsFile: '/s.jsonl' })
  })
  it('rejects bad values', () => {
    expect(() => parseConfig({ statsFile: 's' })).toThrow('statsFile must be an absolute path')
    expect(() => parseConfig({})).toThrow('statsFile must be an absolute path')
    expect(() => parseConfig({ statsFile: '/s', nope: 1 })).toThrow('unknown config keys ["nope"]')
  })
})

describe('classify', () => {
  it('tells hints, skills and the rest apart', () => {
    expect(classify(hints)).toBe('hints')
    expect(classify(skill)).toBe('skill')
    expect(classify(preview)).toBe('rest')
    expect(classify(task)).toBe('rest')
    expect(classify(context)).toBe('rest')
  })
})

describe('orderMessages', () => {
  it('puts hints, then skills, then the rest in their original order', () => {
    const other = msg('skill-invocation', 'skill2', 'other')
    const result = orderMessages([task, context, skill, hints, other, preview])
    expect(result.messages).toEqual([hints, skill, other, task, context, preview])
    expect(result.kinds).toEqual(['hints', 'skill', 'skill', 'rest', 'rest', 'rest'])
    expect(result.moved).toBe(true)
  })
  it('reports no move when the order already holds', () => {
    expect(orderMessages([hints, skill, task]).moved).toBe(false)
  })
  it('is stable: ordering twice gives the same order', () => {
    const once = orderMessages([task, context, skill, hints, preview]).messages
    expect(orderMessages(once).messages).toEqual(once)
  })
  it('handles no messages', () => {
    expect(orderMessages([])).toEqual({ messages: [], kinds: [], moved: false })
  })
})

describe('stabilizeBaseDirectory', () => {
  const home = '/Users/u/.cache/taskbench/abc/home'
  const block = (dir: string) => `<skill_content name="s">\n<skill_resources>\nBase directory for this skill: ${dir}\nResolve relative paths.\n</skill_resources>\n</skill_content>`
  it('replaces the home prefix with ~', () => {
    const result = stabilizeBaseDirectory(block(`${home}/.agents/skills/s`), home)
    expect(result.rewritten).toBe(true)
    expect(result.text).toBe(block('~/.agents/skills/s'))
  })
  it('gives the same text for two different homes', () => {
    const other = '/Users/u/.cache/taskbench/xyz/home'
    expect(stabilizeBaseDirectory(block(`${home}/.agents/skills/s`), home).text).toBe(stabilizeBaseDirectory(block(`${other}/.agents/skills/s`), other).text)
  })
  it('leaves a base directory outside home, or with a sibling prefix, alone', () => {
    expect(stabilizeBaseDirectory(block('/opt/skills/s'), home)).toEqual({ text: block('/opt/skills/s'), rewritten: false })
    expect(stabilizeBaseDirectory(block(`${home}x/s`), home).rewritten).toBe(false)
  })
  it('leaves text without the line alone', () => {
    expect(stabilizeBaseDirectory('nothing', home)).toEqual({ text: 'nothing', rewritten: false })
  })
  it('rejects a bad home', () => {
    expect(() => stabilizeBaseDirectory('x', 'home')).toThrow('home must be an absolute path')
    expect(() => stabilizeBaseDirectory('x', '/home/')).toThrow('without a trailing slash')
  })
})

describe('stabilizeMessage', () => {
  it('returns a new message with the rewritten text and keeps the original untouched', () => {
    const original = msg('skill-invocation', 'Base directory for this skill: /h/.agents/skills/s', 's')
    const result = stabilizeMessage(original, '/h')
    expect(result.rewritten).toBe(true)
    expect(result.message.content[0]?.text).toBe('Base directory for this skill: ~/.agents/skills/s')
    expect(original.content[0]?.text).toBe('Base directory for this skill: /h/.agents/skills/s')
    expect(result.message.source).toBe(original.source)
  })
  it('returns the same object when nothing changes', () => {
    expect(stabilizeMessage(skill, '/h').message).toBe(skill)
  })
})

describe('statsLine', () => {
  it('is one JSON line tagged with the plugin', () => {
    expect(statsLine({ step: 1 })).toBe('{"plugin":"prefix-order","step":1}\n')
  })
})
