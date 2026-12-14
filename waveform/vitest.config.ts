import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ['plugins/**/*.test.ts', 'shared/**/*.test.ts', 'e2e/**/*.test.ts'],
  },
})
