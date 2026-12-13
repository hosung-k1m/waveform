// A probe: proves a bundled plugin loads into the release dsh and sees its services. Removed once real plugins exist.
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-tools'
import { writeFileSync } from 'node:fs'

export const name = 'token-opt-probe'
export const inject = ['tools']

export function apply(ctx: Context, config: { marker: string }): void {
  writeFileSync(config.marker, `tools service: ${typeof ctx.tools}`)
}
