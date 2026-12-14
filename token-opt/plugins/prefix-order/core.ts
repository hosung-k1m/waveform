// prefix-order's logic as pure functions, free of dsh's context. The provider caches a request's prefix only when it is
// byte-identical to an earlier request's, so what is the same in every run (the run hints, the skill content) goes
// first, and what differs per run (the task, the runtime context with the working directory, the workspace preview)
// after it.

export interface Config {
  readonly statsFile: string
}

/** The part of a user message this plugin reads: its source and its content blocks. */
export interface Message {
  readonly source: { readonly kind: string; readonly name?: string }
  readonly content: readonly { readonly type: string; readonly text?: string }[]
}

/** `hints` and `skill` come first, in that order; `rest` keeps its original relative order after them. */
export type Kind = 'hints' | 'skill' | 'rest'

const KINDS = ['hints', 'skill', 'rest'] as const

/** Validate the plugin's config; throws on a bad value. */
export function parseConfig(config: unknown): Config {
  const record = (config ?? {}) as Record<string, unknown>
  const unknown = Object.keys(record).filter(key => key !== 'statsFile')
  if (unknown.length > 0) throw new Error(`prefix-order: unknown config keys ${JSON.stringify(unknown)}`)
  const { statsFile } = record
  if (typeof statsFile !== 'string' || !statsFile.startsWith('/')) {
    throw new Error(`prefix-order: statsFile must be an absolute path, got ${JSON.stringify(statsFile)}`)
  }
  return { statsFile }
}

/**
 * The run-hints plugin's messages have source kind `run-hints`; skill-preload's have `skill-invocation` with the
 * skill's name. workspace-preview borrows `skill-invocation` too, under the name `workspace-preview`, and its text
 * holds the run's absolute paths, so it is not a skill here.
 */
export function classify(message: Message): Kind {
  if (message.source.kind === 'run-hints') return 'hints'
  if (message.source.kind === 'skill-invocation' && message.source.name !== 'workspace-preview') return 'skill'
  return 'rest'
}

/** The messages with the hints first, then the skills, then the rest; each group keeps its relative order. */
export function orderMessages<T extends Message>(messages: readonly T[]): { messages: T[]; kinds: Kind[]; moved: boolean } {
  const kinds = messages.map(classify)
  const ordered = KINDS.flatMap(kind => messages.filter((_, index) => kinds[index] === kind))
  return {
    messages: ordered,
    kinds: ordered.map(classify),
    moved: ordered.some((message, index) => message !== messages[index]),
  }
}

const BASE_DIRECTORY = /^(Base directory for this skill: )(.+)$/m

/**
 * Replace the home directory in a skill's `Base directory for this skill:` line with `~`, so the line is the same in
 * every run. dsh's file tools expand a leading `~/` and a shell does too, so the path still works. A base directory
 * outside `home` is left as it is.
 */
export function stabilizeBaseDirectory(text: string, home: string): { text: string; rewritten: boolean } {
  if (!home.startsWith('/') || home.endsWith('/')) throw new Error(`prefix-order: home must be an absolute path without a trailing slash, got ${JSON.stringify(home)}`)
  let rewritten = false
  const result = text.replace(BASE_DIRECTORY, (whole, label: string, path: string) => {
    if (!path.startsWith(`${home}/`)) return whole
    rewritten = true
    return `${label}~${path.slice(home.length)}`
  })
  return { text: result, rewritten }
}

/** The message with its text blocks passed through stabilizeBaseDirectory; the same object when nothing changed. */
export function stabilizeMessage<T extends Message>(message: T, home: string): { message: T; rewritten: boolean } {
  let rewritten = false
  const content = message.content.map(block => {
    if (block.type !== 'text' || block.text === undefined) return block
    const result = stabilizeBaseDirectory(block.text, home)
    if (!result.rewritten) return block
    rewritten = true
    return { ...block, text: result.text }
  })
  return rewritten ? { message: { ...message, content }, rewritten } : { message, rewritten }
}

/** One JSON line of the stats file. */
export function statsLine(fields: Record<string, unknown>): string {
  return `${JSON.stringify({ plugin: 'prefix-order', ...fields })}\n`
}
