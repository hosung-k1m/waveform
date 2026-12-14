import { describe, expect, it } from 'vitest'
import { renderFile, splitRead } from './read-format.ts'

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

describe('splitRead', () => {
  it('separates a read result into envelope head and tail, the numbered lines and the footer', () => {
    const parts = splitRead(renderFile('/w/a.txt', 'x\ny\n'))
    expect(parts).toEqual({
      head: '<path>/w/a.txt</path>\n<type>file</type>\n<content>\n', lines: ['1: x', '2: y'], rest: ['', '(End of file - total 2 lines)'], tail: '\n</content>', isRead: true,
    })
    expect(parts.head + [...parts.lines, ...parts.rest].join('\n') + parts.tail).toBe(renderFile('/w/a.txt', 'x\ny\n'))
  })
  it('treats any other text as lines with no envelope', () => {
    expect(splitRead('a\nb')).toEqual({ head: '', lines: ['a', 'b'], rest: [], tail: '', isRead: false })
  })
})
