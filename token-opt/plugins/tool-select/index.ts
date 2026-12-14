// tool-select: offers the model only the tools that fit its task (LSH or exhaustive cosine over tool-description
// embeddings), and keeps an always-offered find_tools to bring the omitted ones back.
import type { Context } from '@deepseek-ai/cordis'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-system-prompt'
import type { ToolDefinition } from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-tools'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, isAbsolute } from 'node:path'
import { sectionsToDrop } from '../tool-allowlist/core.ts'
import { buildIndex, findToolsDescription, select, ToolSelection, validateConfig } from './core.ts'
import type { SelectConfig } from './core.ts'

export const name = 'token-opt-tool-select'
export const inject = ['tools', 'systemPrompt']

const FIND_TOOLS = 'find_tools'

export interface PluginConfig extends Partial<SelectConfig> {
  /** Absolute path of the JSONL file this plugin appends one line per decision to. */
  statsFile: string
}

const DEFAULTS: SelectConfig = { search: 'lsh', k: 3, alwaysInclude: ['bash', 'skill', 'read', 'write'], dim: 512, bits: 3, tables: 16, seed: 1 }

interface AgentState {
  selection: ToolSelection
  lift: () => void
  lastDroppedKey: string
}

export function apply(ctx: Context, config: PluginConfig): void {
  if (typeof config?.statsFile !== 'string' || !isAbsolute(config.statsFile)) throw new Error(`tool-select: statsFile must be an absolute path, got ${JSON.stringify(config?.statsFile)}`)
  const { statsFile, ...overrides } = config
  const settings: SelectConfig = { ...DEFAULTS, ...overrides }
  validateConfig(settings)
  mkdirSync(dirname(statsFile), { recursive: true })
  const stat = (record: Record<string, unknown>): void => appendFileSync(statsFile, `${JSON.stringify({ plugin: 'tool-select', ...record })}\n`)
  const states = new WeakMap<Agent, AgentState>()
  let findToolsRegistered = false

  const restrictOmitted = (agent: Agent, state: AgentState): void => {
    state.lift()
    const omitted = [...state.selection.omittedNames]
    state.lift = omitted.length === 0 ? () => {} : agent.ctx.tools.restrict({ deny: omitted })
  }

  const findTools = (agent: Agent, omittedAtStart: readonly string[]): ToolDefinition => ({
    name: FIND_TOOLS,
    description: findToolsDescription(omittedAtStart),
    parameters: {
      type: 'object',
      properties: {
        names: { type: 'array', items: { type: 'string' }, description: 'Exact names of omitted tools to enable.' },
        query: { type: 'string', description: 'A short description of what you need to do; the best matching omitted tools are enabled.' },
      },
      additionalProperties: false,
    },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    execute: (args) => {
      const state = states.get(agent) ?? (() => { throw new Error('find_tools: no tool selection has been made for this agent') })()
      const { names, query } = args as { names?: string[]; query?: string }
      const start = performance.now()
      const added = state.selection.enable({ ...names === undefined ? {} : { names }, ...query === undefined ? {} : { query } })
      restrictOmitted(agent, state)
      stat({ event: 'find', names: names ?? [], query: query ?? null, enabled: added, micros: Math.round((performance.now() - start) * 1000) })
      return Promise.resolve(added.length === 0
        ? 'Nothing new to enable: those tools are already available.'
        : `Enabled ${added.join(', ')}. They are available from your next step.`)
    },
  })

  ctx.on('agent/inbox/inserted', ({ agent, message }) => {
    if (states.has(agent)) return
    const texts = message.content.flatMap(block => block.type === 'text' ? [block.text] : [])
    // executable() without a step's tool set is undefined for conditional (`when`) tools: they are not ours to select.
    const catalog = ctx.tools.schemas(agent).filter(schema => ctx.tools.executable(schema.name, agent) !== undefined).map(schema => ({
      name: schema.name,
      description: schema.description,
      parameterNames: Object.keys((schema.parameters as { properties?: object }).properties ?? {}),
      chars: JSON.stringify(schema).length,
    }))
    const index = buildIndex(catalog, settings)
    const selected = select(index, texts)
    const state: AgentState = { selection: new ToolSelection(index, selected), lift: () => {}, lastDroppedKey: '' }
    states.set(agent, state)
    restrictOmitted(agent, state)
    if (selected.omitted.length > 0 && !findToolsRegistered) {
      findToolsRegistered = true
      ctx.tools.register(findTools(agent, selected.omitted))
    }
    stat({
      event: 'select', mode: selected.mode, offered: selected.offered.length, total: selected.total, offeredNames: selected.offered,
      droppedChars: selected.droppedChars, micros: selected.micros, ...selected.recall === undefined ? {} : { recall: selected.recall },
    })
  })

  // A model that calls an omitted tool is told where to get it, instead of the executor's bare unknown-tool error.
  ctx.on('tools/pre-execute', (exec, next) => {
    const state = exec.agent === undefined ? undefined : states.get(exec.agent)
    if (state === undefined || !state.selection.isOmitted(exec.name)) return next()
    stat({ event: 'blocked', tool: exec.name })
    return Promise.resolve({ kind: 'deny', reason: `tool "${exec.name}" is not offered in this session. Call find_tools with {"names": ["${exec.name}"]} to enable it, then call it from your next step.` })
  })

  // Guidance for tools that are not offered goes with them.
  ctx.on('system-prompt/assemble', async (_assembly, { agent }, next) => {
    const assembly = await next()
    const state = agent === undefined ? undefined : states.get(agent)
    if (agent === undefined || state === undefined) return assembly
    const registered = new Set(state.selection.index.tools.map(tool => tool.name))
    const drop = new Set(sectionsToDrop(registered, new Set(state.selection.offeredNames)))
    const dropped = assembly.sections.filter(section => drop.has(section.name))
    const key = dropped.map(section => section.name).join(',')
    if (key !== state.lastDroppedKey) {
      state.lastDroppedKey = key
      stat({ event: 'sections', dropped: dropped.map(section => section.name), droppedChars: dropped.reduce((sum, section) => sum + section.text.length, 0) })
    }
    return { ...assembly, sections: assembly.sections.filter(section => !drop.has(section.name)) }
  })
}
