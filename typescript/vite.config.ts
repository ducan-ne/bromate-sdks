import { defineConfig } from 'vite-plus'

export default defineConfig({
  pack: {
    entry: 'src/index.ts',
    dts: true,
    platform: 'node',
    fixedExtension: false,
    sourcemap: true,
    // An SDK depends on nothing, so what it uses is in it.
    deps: { onlyBundle: ['mime', 'ws'] },
  },
  test: { include: ['test/**/*.test.ts'] },
})
