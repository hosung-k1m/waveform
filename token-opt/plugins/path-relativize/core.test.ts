import { describe, expect, it } from 'vitest'
import { parseConfig, relativePath, relativizeText, statsLine } from './core.ts'

const root = '/Users/u/run/workspace'

describe('parseConfig', () => {
  it('accepts an absolute statsFile', () => {
    expect(parseConfig({ statsFile: '/s.jsonl' })).toEqual({ statsFile: '/s.jsonl' })
  })
  it('rejects bad values', () => {
    expect(() => parseConfig({ statsFile: 's' })).toThrow('statsFile must be an absolute path')
    expect(() => parseConfig(undefined)).toThrow('statsFile must be an absolute path')
    expect(() => parseConfig({ statsFile: '/s', nope: 1 })).toThrow('unknown config keys ["nope"]')
  })
})

describe('relativePath', () => {
  it('strips the root', () => {
    expect(relativePath(`${root}/a/b.csv`, root)).toBe('a/b.csv')
  })
  it('leaves a path outside the root, a sibling prefix, and the root itself alone', () => {
    expect(relativePath('/etc/hosts', root)).toBe('/etc/hosts')
    expect(relativePath(`${root}-2/a`, root)).toBe(`${root}-2/a`)
    expect(relativePath(root, root)).toBe(root)
    expect(relativePath(`${root}/`, root)).toBe(`${root}/`)
  })
  it('rejects a bad root', () => {
    expect(() => relativePath('/a/b', '/')).toThrow('root must be an absolute path')
    expect(() => relativePath('/a/b', '/a/')).toThrow('without a trailing slash')
  })
})

describe('relativizeText', () => {
  const body = '\n<type>file</type>\n<content>\n1: x\n\n(End of file - total 1 lines)\n</content>'
  it('rewrites the path of a read, write and read_image envelope', () => {
    for (const tool of ['read', 'write', 'read_image']) {
      expect(relativizeText(tool, `<path>${root}/out.csv</path>${body}`, root)).toBe(`<path>out.csv</path>${body}`)
    }
  })
  it('rewrites only the header, even when the content repeats the path', () => {
    const text = `<path>${root}/a.txt</path>${body.replace('x', `<path>${root}/a.txt</path>`)}`
    expect(relativizeText('read', text, root)).toBe(`<path>a.txt</path>${body.replace('x', `<path>${root}/a.txt</path>`)}`)
  })
  it('rewrites the path in the edit sentence, with spaces in it', () => {
    expect(relativizeText('edit', `The file ${root}/my notes.txt has been updated successfully.`, root)).toBe('The file my notes.txt has been updated successfully.')
    expect(relativizeText('edit', `The file ${root}/a has been updated. All occurrences were successfully replaced.`, root)).toBe('The file a has been updated. All occurrences were successfully replaced.')
  })
  it('leaves a path outside the root, other tools and other text alone', () => {
    const outside = `<path>/etc/hosts</path>${body}`
    expect(relativizeText('read', outside, root)).toBe(outside)
    expect(relativizeText('bash', `<path>${root}/a</path>${body}`, root)).toBe(`<path>${root}/a</path>${body}`)
    expect(relativizeText('read', 'no envelope', root)).toBe('no envelope')
  })
  it('shrinks the text by the root and the slash', () => {
    const text = `<path>${root}/a.csv</path>${body}`
    expect(text.length - relativizeText('read', text, root).length).toBe(root.length + 1)
  })
})

describe('statsLine', () => {
  it('is one JSON line tagged with the plugin', () => {
    expect(statsLine({ tool: 'read' })).toBe('{"plugin":"path-relativize","tool":"read"}\n')
  })
})
