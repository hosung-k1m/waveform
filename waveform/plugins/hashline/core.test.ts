import { describe, expect, it } from 'vitest'
import { applyEdits, hashLine, parseEditArgs, splitLines, tagReadOutput } from './core.ts'
import type { Edit } from './core.ts'

const H = 3 as const
const ref = (text: string, line: number) => ({ line, hash: hashLine(text, H) })
const edit = (lines: string[], from: number, to: number, newText: string): Edit => ({
  start: ref(lines[from - 1] as string, from), end: ref(lines[to - 1] as string, to), newText,
})
const ok = (r: ReturnType<typeof applyEdits>) => { if (r.kind !== 'ok') throw new Error(JSON.stringify(r)); return r.content }

describe('tagReadOutput', () => {
  const read = (body: string) => `<path>/a.txt</path>\n<type>file</type>\n<content>\n${body}\n</content>`
  it('tags every line and keeps footer', () => {
    const out = tagReadOutput(read('3: alpha\n4: \n5: beta\n\n(End of file - total 5 lines)'), H)
    expect(out.text).toBe(read(`3#${hashLine('alpha', H)}: alpha\n4#${hashLine('', H)}: \n5#${hashLine('beta', H)}: beta\n\n(End of file - total 5 lines)`))
    expect(out.lines).toBe(3)
    expect(out.addedChars).toBe(out.text.length - read('3: alpha\n4: \n5: beta\n\n(End of file - total 5 lines)').length)
  })
  it('handles an empty file', () => {
    expect(tagReadOutput(read('(End of file - total 0 lines)'), 2).lines).toBe(0)
  })
  it('hashes truncated lines on the kept prefix', () => {
    const long = 'x'.repeat(2000)
    const out = tagReadOutput(read(`1: ${long}... (line truncated to 2000 chars)\n\n(End of file - total 1 lines)`), H)
    expect(out.text).toContain(`1#${hashLine(long, H)}: `)
  })
  it('rejects non-read text and gaps', () => {
    expect(() => tagReadOutput('nope', H)).toThrow('envelope')
    expect(() => tagReadOutput(read('1: a\n3: b\n\n(End of file - total 3 lines)'), H)).toThrow('consecutive')
  })
})

describe('applyEdits', () => {
  const lines = ['a', 'b', 'c', 'd', 'e']
  const file = lines.join('\n') + '\n'
  it('replaces a range', () => {
    expect(ok(applyEdits(file, [edit(lines, 2, 3, 'X\nY\nZ')], 'f', H))).toBe('a\nX\nY\nZ\nd\ne\n')
  })
  it('deletes with empty new_text', () => {
    expect(ok(applyEdits(file, [edit(lines, 2, 3, '')], 'f', H))).toBe('a\nd\ne\n')
  })
  it('applies several edits in any order using original line numbers', () => {
    const r = applyEdits(file, [edit(lines, 4, 4, 'D1\nD2'), edit(lines, 1, 2, 'AB'), edit(lines, 5, 5, '')], 'f', H)
    expect(ok(r)).toBe('AB\nc\nD1\nD2\n')
    if (r.kind === 'ok') expect(r.applied).toBe(3)
  })
  it('rejects a stale hash, writes nothing and shows fresh lines', () => {
    const r = applyEdits('a\nB!\nc\nd\ne\n', [edit(lines, 2, 2, 'x')], 'f', H)
    expect(r.kind).toBe('stale')
    if (r.kind === 'stale') {
      expect(r.mismatches).toHaveLength(2)
      expect(r.fresh).toContain(`2#${hashLine('B!', H)}: B!`)
      expect(r.fresh).toContain(`1#${hashLine('a', H)}: a`)
    }
  })
  it('one stale edit blocks the others', () => {
    const r = applyEdits('a\nb\nc\nd\nQ\n', [edit(lines, 1, 1, 'z'), edit(lines, 5, 5, 'y')], 'f', H)
    expect(r.kind).toBe('stale')
  })
  it('reports a line past the end', () => {
    const r = applyEdits('a\n', [{ start: { line: 9, hash: 'abc' }, end: { line: 9, hash: 'abc' }, newText: '' }], 'f', H)
    expect(r.kind).toBe('stale')
    if (r.kind === 'stale') expect(r.mismatches[0]?.reason).toContain('does not exist')
  })
  it('rejects overlapping edits', () => {
    expect(() => applyEdits(file, [edit(lines, 1, 3, 'x'), edit(lines, 3, 4, 'y')], 'f', H)).toThrow('overlap')
  })
  it('preserves CRLF', () => {
    const crlf = 'a\r\nb\r\nc\r\n'
    expect(ok(applyEdits(crlf, [edit(['a', 'b', 'c'], 2, 2, 'X\nY')], 'f', H))).toBe('a\r\nX\r\nY\r\nc\r\n')
    expect(splitLines(crlf).map(l => l.text)).toEqual(['a', 'b', 'c'])
  })
  it('keeps a missing trailing newline', () => {
    expect(ok(applyEdits('a\nb', [edit(['a', 'b'], 2, 2, 'X\nY')], 'f', H))).toBe('a\nX\nY')
  })
  it('keeps a trailing newline', () => {
    expect(ok(applyEdits('a\nb\n', [edit(['a', 'b'], 2, 2, 'X')], 'f', H))).toBe('a\nX\n')
  })
  it('deleting an unterminated last line leaves the file unterminated', () => {
    expect(ok(applyEdits('a\nb', [edit(['a', 'b'], 2, 2, '')], 'f', H))).toBe('a')
  })
  it('a trailing newline in new_text is not an extra line, but "\\n" is one blank line', () => {
    expect(ok(applyEdits(file, [edit(lines, 1, 1, 'X\n')], 'f', H))).toBe('X\nb\nc\nd\ne\n')
    expect(ok(applyEdits(file, [edit(lines, 1, 1, '\n')], 'f', H))).toBe('\nb\nc\nd\ne\n')
  })
  it('estimates the equivalent old_string request', () => {
    const r = applyEdits(file, [edit(lines, 2, 3, 'X')], 'f', H)
    if (r.kind !== 'ok') throw new Error('stale')
    expect(r.oldStringChars).toBe('b\nc'.length)
    expect(r.baselineRequestChars).toBe(JSON.stringify({ file_path: 'f', old_string: 'b\nc', new_string: 'X' }).length)
  })
})

describe('parseEditArgs', () => {
  const good = { file_path: 'f', edits: [{ start: { line: 1, hash: 'abc' }, end: { line: 2, hash: 'def' }, new_text: 'x' }] }
  it('parses', () => expect(parseEditArgs(good, H).edits[0]?.end.line).toBe(2))
  it('rejects bad hash length, order and shape', () => {
    expect(() => parseEditArgs(good, 2)).toThrow('2 hex')
    expect(() => parseEditArgs({ ...good, edits: [{ ...good.edits[0], end: { line: 0, hash: 'abc' } }] }, H)).toThrow('positive')
    expect(() => parseEditArgs({ ...good, edits: [{ ...good.edits[0], start: { line: 3, hash: 'abc' } }] }, H)).toThrow('before start')
    expect(() => parseEditArgs({ file_path: 'f', edits: [] }, H)).toThrow('non-empty')
    expect(() => parseEditArgs({ ...good, edits: [{ ...good.edits[0], new_text: 1 }] }, H)).toThrow('new_text')
  })
})
