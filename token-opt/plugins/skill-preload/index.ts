// skill-preload: injects the full content of every catalog skill before the first model request, in the form dsh uses
// for a skill the user invokes directly, so the model need not spend a round trip on the `skill` tool.
import type { Context } from '@deepseek-ai/cordis'
import type { Agent, PreStepDecision } from '@deepseek-ai/dsh-agent'
import type { UserMessage } from '@deepseek-ai/dsh-llm'
import type {} from '@deepseek-ai/dsh-skill'
import type {} from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-working-directory'
import { randomUUID } from 'node:crypto'
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { injectionFor, parseConfig, repeatedSkillCall, selectPreload, statsLine, withInjections, withoutCatalog } from './core.ts'

export const name = 'token-opt-skill-preload'
export const inject = ['agents', 'tools', 'skills', 'workingDirectory']

export function apply(ctx: Context, rawConfig: unknown): void {
  const config = parseConfig(rawConfig)
  mkdirSync(dirname(config.statsFile), { recursive: true })
  const record = (fields: Record<string, unknown>): void => appendFileSync(config.statsFile, statsLine(fields))
  const decided = new WeakSet<Agent>()
  const catalogDropped = new WeakSet<Agent>()
  const preloaded = new Set<string>()

  // Prepended, so this runs outside tool-skill's catalog listener and appends after the catalog message. dsh persists
  // what a pre-step returns, so every later request repeats this prefix byte for byte; we decide once per agent.
  ctx.on('agent/pre-step', async ({ agent, signal }, next): Promise<PreStepDecision> => {
    const decision = await next()
    if (decision.kind === 'reject') return decision
    // tool-skill re-offers the catalog on every step while it was never persisted, so strip it on each one.
    if (catalogDropped.has(agent)) return { ...decision, messages: withoutCatalog(decision.messages) }
    if (decided.has(agent)) return decision
    const skillTool = ctx.tools.get('skill', agent)
    if (skillTool === undefined) return decision
    decided.add(agent)
    signal.throwIfAborted()
    const lookup = { cwd: await ctx.workingDirectory.ensure(agent, signal), signal, scope: agent }
    const catalog = (await ctx.skills.list(lookup)).map(skill => ({ name: skill.name, modelInvocable: skill.invocation.modelInvocable }))
    const names = selectPreload(catalog, config.maxSkills)
    if (names === undefined) {
      record({ event: 'skipped', catalog: catalog.length, preloaded: 0, chars: 0, maxSkills: config.maxSkills })
      return decision
    }
    const injections: UserMessage[] = []
    let chars = 0
    for (const skillName of names) {
      const skill = await ctx.skills.get(skillName, lookup)
      if (skill === undefined) throw new Error(`skill-preload: skill "${skillName}" is in the catalog but cannot be loaded`)
      // The `skill` tool's own renderer produces the `<skill_content>` block, exactly as a tool call would show it.
      const [block, ...rest] = skillTool.output.render({ name: skillName }, {
        name: skill.name,
        provider: skill.provider,
        ...skill.resourceBase === undefined ? {} : { resourceBase: { ...skill.resourceBase } },
        content: skill.content,
      })
      if (block?.type !== 'text' || rest.length > 0) throw new Error('skill-preload: the skill tool rendered something other than one text block')
      chars += block.text.length
      preloaded.add(skillName)
      injections.push({ id: randomUUID(), ...injectionFor(skillName, block.text) } as unknown as UserMessage)
    }
    record({ event: 'preloaded', catalog: catalog.length, preloaded: names.length, chars, dropCatalog: config.dropCatalog })
    if (config.dropCatalog) catalogDropped.add(agent)
    const messages = config.dropCatalog ? withoutCatalog(decision.messages) : decision.messages
    return { ...decision, messages: withInjections(messages, injections) }
  }, { prepend: true })

  ctx.on('session/event', (_session, event) => {
    if (event.type !== 'tool/call') return
    const repeated = repeatedSkillCall(event.data, preloaded)
    if (repeated !== undefined) record({ event: 'repeat-skill-call', skill: repeated })
  })
}
