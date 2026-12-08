import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Resolves the `@/` alias from tsconfig.json (Vite 8 option).
  resolve: { tsconfigPaths: true },
  test: {
    // Unit tests of pure helpers only, so no DOM environment.
    environment: 'node',
    include: ['src/**/*.spec.ts'],
  },
})
