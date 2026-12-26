import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/cli.ts'],
  format: ['cjs'],
  outDir: 'lib',
  platform: 'node',
  target: 'node20',
  clean: true,
});
