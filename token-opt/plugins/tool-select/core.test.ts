import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildIndex, findToolsDescription, search, searchLsh, sectionsToDrop, select, ToolSelection, tokenize } from './core.ts'
import type { SelectConfig, ToolInfo } from './core.ts'

// The 17 tool definitions of the headless profile's first request, as the mock model server recorded them.
const catalog = JSON.parse(readFileSync(new URL('./fixtures/catalog.json', import.meta.url), 'utf8')) as ToolInfo[]
const base: SelectConfig = { search: 'lsh', k: 3, alwaysInclude: ['bash', 'skill', 'read', 'write'], dim: 512, bits: 3, tables: 16, seed: 1 }
const queries = [
  'Use your skill to total the numbers in data.txt and tell me the sum.',
  'search the repository for the function definition and edit the file to fix the bug',
  'find all files matching *.py and grep for TODO',
  'fetch the web page at the url and summarize it',
  'run a long background job and check its output, then kill it',
  'set a goal and track progress with a todo list',
  'view the png image screenshot',
]

describe('tokenize', () => {
  it('lowercases and splits snake_case and punctuation', () => {
    expect(tokenize('Update_Goal: the GOAL, x')).toEqual(['update', 'goal', 'the', 'goal'])
  })
})

describe('select', () => {
  it('is deterministic for a seed and differs across seeds in its hyperplanes', () => {
    const a = select(buildIndex(catalog, base), [queries[1]!])
    const b = select(buildIndex(catalog, base), [queries[1]!])
    expect({ ...a, micros: 0 }).toEqual({ ...b, micros: 0 })
    const x = buildIndex(catalog, base)
    const y = buildIndex(catalog, { ...base, seed: 2 })
    expect(x.planes[0]![0]).toEqual(buildIndex(catalog, base).planes[0]![0])
    expect(x.planes[0]![0]).not.toEqual(y.planes[0]![0])
  })

  it('always offers alwaysInclude and never more than k others', () => {
    for (const search of ['lsh', 'exhaustive'] as const) {
      for (const query of queries) {
        const selection = select(buildIndex(catalog, { ...base, search }), [query])
        for (const name of base.alwaysInclude) expect(selection.offered).toContain(name)
        expect(selection.offered.length).toBeLessThanOrEqual(base.alwaysInclude.length + base.k)
        expect([...selection.offered, ...selection.omitted].sort()).toEqual(catalog.map(tool => tool.name).sort())
      }
    }
  })

  it('exhaustive ranks every tool and picks the best matches', () => {
    const selection = select(buildIndex(catalog, { ...base, search: 'exhaustive', alwaysInclude: ['bash'] }), [queries[3]!])
    expect(selection.mode).toBe('exhaustive')
    expect(selection.recall).toBeUndefined()
    expect(selection.offered).toContain('web_fetch')
    const jobs = select(buildIndex(catalog, { ...base, search: 'exhaustive', alwaysInclude: ['bash'] }), [queries[4]!])
    expect(jobs.offered).toEqual(expect.arrayContaining(['job_output', 'job_kill']))
  })

  it('lsh agrees with exhaustive search on most of the top-k, and reports the overlap', () => {
    const recalls = queries.map(query => select(buildIndex(catalog, base), [query]).recall!)
    expect(recalls.every(recall => recall >= 0 && recall <= 1)).toBe(true)
    expect(recalls.reduce((sum, recall) => sum + recall, 0) / recalls.length).toBeGreaterThan(0.9)
  })

  it('searchLsh returns a subset-ranked top-k that is the exhaustive top-k when one table has zero bits of pruning', () => {
    const index = buildIndex(catalog, { ...base, bits: 1, tables: 64 })
    const lsh = searchLsh(index, [queries[3]!], 3)
    expect(lsh.length).toBeLessThanOrEqual(3)
    expect(lsh).toEqual(search(index, [queries[3]!], 3))
  })

  it('more hyperplane bits per table prune more candidates and recall less', () => {
    const mean = (bits: number): number => queries.reduce((sum, query) => sum + select(buildIndex(catalog, { ...base, bits, tables: 2 }), [query]).recall!, 0) / queries.length
    expect(mean(10)).toBeLessThan(mean(2))
  })

  it('counts the dropped definition characters and the tools offered', () => {
    const selection = select(buildIndex(catalog, base), [queries[0]!])
    const omitted = new Set(selection.omitted)
    expect(selection.droppedChars).toBe(catalog.filter(tool => omitted.has(tool.name)).reduce((sum, tool) => sum + tool.chars, 0))
    expect(selection.total).toBe(catalog.length)
  })

  it('fails on an alwaysInclude name that is not a tool, and on a bad config', () => {
    expect(() => buildIndex(catalog, { ...base, alwaysInclude: ['nope'] })).toThrow('alwaysInclude names unknown tools nope')
    expect(() => buildIndex(catalog, { ...base, bits: 0 })).toThrow('bits must be a positive integer')
    expect(() => buildIndex(catalog, { ...base, search: 'ann' as 'lsh' })).toThrow("search must be 'lsh' or 'exhaustive'")
  })
})

describe('find_tools selection', () => {
  const make = (): ToolSelection => {
    const index = buildIndex(catalog, base)
    return new ToolSelection(index, select(index, [queries[0]!]))
  }

  it('re-enables tools by name', () => {
    const selection = make()
    const target = selection.omittedNames.find(name => name === 'glob') ?? selection.omittedNames[0]!
    expect(selection.isOmitted(target)).toBe(true)
    expect(selection.enable({ names: [target] })).toEqual([target])
    expect(selection.isOmitted(target)).toBe(false)
    expect(selection.offeredNames).toContain(target)
    expect(selection.enable({ names: [target] })).toEqual([])
  })

  it('re-enables the best matches for a query', () => {
    const selection = make()
    const added = selection.enable({ query: 'kill the background job and read its output' })
    expect(added.length).toBeGreaterThan(0)
    for (const name of added) expect(selection.isOmitted(name)).toBe(false)
  })

  it('rejects unknown names and empty requests with the omitted list', () => {
    const selection = make()
    expect(() => selection.enable({ names: ['nope'] })).toThrow('unknown tool nope; omitted tools:')
    expect(() => selection.enable({})).toThrow('pass names or a query')
    expect(selection.isOmitted('nope')).toBe(false)
  })

  it('describes the omitted tools compactly', () => {
    expect(findToolsDescription(['a', 'b'])).toContain('Omitted: a, b.')
  })
})

describe('sectionsToDrop', () => {
  const registered = new Set(['bash', 'read', 'job_list', 'job_output', 'job_kill', 'get_goal', 'web_fetch'])
  it('drops a section only when none of its registered tools is offered', () => {
    expect(sectionsToDrop(registered, new Set(['bash', 'job_list']))).toEqual(['tool:goal', 'tool:web_fetch', 'tool:read'])
    expect(sectionsToDrop(registered, registered)).toEqual([])
  })
})
