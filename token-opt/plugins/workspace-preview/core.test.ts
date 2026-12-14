import { describe, expect, it } from 'vitest'
import { decodeText, injectionFor, inlineFiles, parseConfig, renderListing, renderPreview, walk } from './core.ts'
import type { Entry, Listed } from './core.ts'

const file = (path: string, size: number): Entry => ({ path, type: 'file', size })
const bytes = (text: string) => new TextEncoder().encode(text)
const limits = { maxFileBytes: 100, maxTotalBytes: 150 }

describe('parseConfig', () => {
  const ok = { maxDepth: 2, maxEntries: 50, maxFileBytes: 4096, maxTotalBytes: 16384, statsFile: '/tmp/s.jsonl' }
  it('accepts a complete config and defaults relativePaths to false', () => expect(parseConfig(ok)).toEqual({ ...ok, relativePaths: false }))
  it('rejects an unknown key', () => expect(() => parseConfig({ ...ok, depth: 2 })).toThrow('unknown config keys ["depth"]'))
  it.each(['maxDepth', 'maxEntries', 'maxFileBytes', 'maxTotalBytes'])('rejects a missing or bad %s', key => {
    expect(() => parseConfig({ ...ok, [key]: undefined })).toThrow(`${key} must be a positive integer`)
    expect(() => parseConfig({ ...ok, [key]: 0 })).toThrow(`${key} must be a positive integer`)
  })
  it('accepts relativePaths as a boolean and rejects anything else', () => {
    expect(parseConfig({ ...ok, relativePaths: true })).toEqual({ ...ok, relativePaths: true })
    expect(() => parseConfig({ ...ok, relativePaths: 'yes' })).toThrow('relativePaths must be a boolean')
  })
  it('rejects a relative statsFile', () => expect(() => parseConfig({ ...ok, statsFile: 'x' })).toThrow('statsFile must be an absolute path'))
})

describe('decodeText', () => {
  it('decodes UTF-8', () => expect(decodeText(bytes('héllo'))).toBe('héllo'))
  it('rejects a NUL byte', () => expect(decodeText(new Uint8Array([97, 0, 98]))).toBeUndefined())
  it('rejects invalid UTF-8', () => expect(decodeText(new Uint8Array([0xff, 0xfe, 0x41]))).toBeUndefined())
})

describe('inlineFiles', () => {
  const contents: Record<string, Uint8Array> = { a: bytes('aaaa'), big: bytes('b'.repeat(200)), bin: new Uint8Array([1, 0, 2]), c: bytes('c'.repeat(90)), d: bytes('dd') }
  const read = async (entry: Entry) => contents[entry.path]!
  const entries = [file('a', 4), file('big', 200), file('bin', 3), { path: 'dir', type: 'directory' } as Entry, file('c', 90), file('d', 2)]

  it('keeps listing order, skips big and binary files, and respects the total budget', async () => {
    const out = await inlineFiles(entries, limits, read)
    expect(out.files.map(f => f.entry.path)).toEqual(['a', 'c', 'd'])
    expect(out.skipped.map(e => e.path)).toEqual(['big', 'bin'])
    expect(out.bytes).toBe(96)
  })
  it('skips a file that would exceed the budget but still takes a later one that fits', async () => {
    const out = await inlineFiles([file('c', 90), file('a', 4), file('c', 90), file('d', 2)], { maxFileBytes: 100, maxTotalBytes: 100 }, read)
    expect(out.files.map(f => f.entry.path)).toEqual(['c', 'a', 'd'])
    expect(out.skipped).toHaveLength(1)
  })
  it('does not read a file of unknown size', async () => {
    const out = await inlineFiles([{ path: 'a', type: 'file' }], limits, read)
    expect(out.skipped).toHaveLength(1)
  })
})

describe('renderListing', () => {
  it('shows sizes, marks directories and notes truncation', () => {
    const text = renderListing([file('a.txt', 4), { path: 'sub', type: 'directory' }, file('sub/b', 7)], true)
    expect(text).toBe('a.txt (4 bytes)\nsub/\nsub/b (7 bytes)\n(listing truncated: more entries exist than are shown)')
  })
  it('says so when empty', () => expect(renderListing([], false)).toBe('(empty)'))
})

describe('renderPreview', () => {
  it('wraps listing, files and skipped names in the tag', async () => {
    const entries = [file('a', 4), file('big', 200)]
    const inlined = await inlineFiles(entries, limits, async () => bytes('aaaa'))
    const text = renderPreview(entries, false, inlined, e => `/w/${e.path}`)
    expect(text.startsWith('<workspace_preview>\nThese are the working directory')).toBe(true)
    expect(text).toContain('<path>/w/a</path>')
    expect(text).toContain('Not inlined (binary, too large, or over budget; use read): big')
    expect(text.endsWith('</workspace_preview>')).toBe(true)
  })
})

describe('injectionFor', () => {
  it('has a source kind of its own, not a skill invocation', () => {
    expect(injectionFor('t')).toEqual({ role: 'user', content: [{ type: 'text', text: 't' }], source: { kind: 'workspace-preview', form: 'instructions' } })
  })
})

describe('walk', () => {
  // A tree: a.txt, sub/{b.txt, deep/{c.txt}}, z.txt
  const tree: Record<string, Listed<string>[]> = {
    '': [{ name: 'a.txt', type: 'file', size: 1, target: 'a.txt' }, { name: 'sub', type: 'directory', target: 'sub' }, { name: 'z.txt', type: 'file', size: 3, target: 'z.txt' }],
    sub: [{ name: 'b.txt', type: 'file', size: 2, target: 'sub/b.txt' }, { name: 'deep', type: 'directory', target: 'sub/deep' }],
    'sub/deep': [{ name: 'c.txt', type: 'file', size: 4, target: 'sub/deep/c.txt' }],
  }
  const opened: string[] = []
  const listDir = async (dir: string): Promise<Listed<string>[]> => { opened.push(dir); return tree[dir] ?? [] }

  it('lists depth first in the lister order and maps each path to its target', async () => {
    opened.length = 0
    const out = await walk('', listDir, { maxDepth: 3, maxEntries: 20 })
    expect(out.entries.map(e => e.path)).toEqual(['a.txt', 'sub', 'sub/b.txt', 'sub/deep', 'sub/deep/c.txt', 'z.txt'])
    expect(out.entries[0]).toEqual({ path: 'a.txt', type: 'file', size: 1 })
    expect(out.entries[1]).toEqual({ path: 'sub', type: 'directory' })
    expect(out.targets.get('sub/deep/c.txt')).toBe('sub/deep/c.txt')
    expect(out.truncated).toBe(false)
  })

  it('does not open a directory below maxDepth and reports the truncation', async () => {
    opened.length = 0
    const out = await walk('', listDir, { maxDepth: 2, maxEntries: 20 })
    expect(out.entries.map(e => e.path)).toEqual(['a.txt', 'sub', 'sub/b.txt', 'sub/deep', 'z.txt'])
    expect(opened).toEqual(['', 'sub'])
    expect(out.truncated).toBe(true)
  })

  it('stops at maxEntries and reports the truncation', async () => {
    const out = await walk('', listDir, { maxDepth: 3, maxEntries: 3 })
    expect(out.entries.map(e => e.path)).toEqual(['a.txt', 'sub', 'sub/b.txt'])
    expect(out.truncated).toBe(true)
  })

  it('is not truncated when the tree fits exactly', async () => {
    const out = await walk('', listDir, { maxDepth: 3, maxEntries: 6 })
    expect(out.entries).toHaveLength(6)
    expect(out.truncated).toBe(false)
  })
})
