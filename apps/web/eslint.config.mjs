// Biome (root biome.json) formats and lints the whole repo. ESLint only adds
// the Next.js and React rules from eslint-config-next.
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';

export default defineConfig([
  ...nextVitals,
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);
