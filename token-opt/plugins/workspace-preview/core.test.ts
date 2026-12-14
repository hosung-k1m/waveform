import { describe, expect, it } from 'vitest'
import { decodeText, injectionFor, inlineFiles, parseConfig, renderFile, renderListing, renderPreview, statsLine, withInjections } from './core.ts'
import type { Entry } from './core.ts'

const file = (path: string, size: number): Entry => ({ path, type: 'file', size })
const bytes = (text: string) => new TextEncoder().encode(text)
const limits = { maxFileBytes: 100, maxTotalBytes: 150 }

describe('parseConfig', () => {
  const ok = { maxDepth: 2, maxEntries: 50, maxFileBytes: 4096, maxTotalBytes: 16384, statsFile: '/tmp/s.jsonl' }
  it('accepts a complete config', () => expect(parseConfig(ok)).toEqual(ok))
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

describe('renderFile', () => {
  it('matches the read tool envelope', () => {
    expect(renderFile('/w/a.txt', 'x\ny\n')).toBe('<path>/w/a.txt</path>\n<type>file</type>\n<content>\n1: x\n2: y\n\n(End of file - total 2 lines)\n</content>')
  })
  it('counts a last line without a newline and strips carriage returns', () => {
    expect(renderFile('/w/a', 'x\r\ny')).toContain('1: x\n2: y\n\n(End of file - total 2 lines)')
  })
  it('renders an empty file as the footer only', () => {
    expect(renderFile('/w/e', '')).toBe('<path>/w/e</path>\n<type>file</type>\n<content>\n(End of file - total 0 lines)\n</content>')
  })
  it('truncates a very long line like read', () => {
    expect(renderFile('/w/l', 'a'.repeat(2001))).toContain(`1: ${'a'.repeat(2000)}... (line truncated to 2000 chars)`)
  })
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

describe('injectionFor and withInjections', () => {
  it('uses an existing user-message source kind', () => {
    expect(injectionFor('t')).toEqual({ role: 'user', content: [{ type: 'text', text: 't' }], source: { kind: 'skill-invocation', name: 'workspace-preview', form: 'instructions' } })
  })
  it('appends after the messages and leaves them untouched', () => {
    const prompt = Object.freeze({ role: 'user' })
    const out = withInjections<object>(Object.freeze([prompt]), [injectionFor('t')])
    expect(out[0]).toBe(prompt)
    expect(out).toHaveLength(2)
  })
})

describe('statsLine', () => {
  it('is one JSON line tagged with the plugin', () => expect(statsLine({ event: 'injected' })).toBe('{"plugin":"workspace-preview","event":"injected"}\n'))
})
