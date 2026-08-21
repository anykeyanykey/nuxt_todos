import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.spec.ts'],
  },
  resolve: {
    alias: {
      '#shared': `${root}/shared`,
      '~': `${root}/app`,
      '~~': root,
    },
  },
})
