import { defineConfig } from 'vite';
import { getConfig } from '@electron-forge/plugin-vite/dist/config/vite.main.config.js';
import { builtinModules } from 'node:module';

export default defineConfig((forgeEnv) =>
  getConfig(forgeEnv, {
    build: {
      lib: {
        entry: 'src/main/index.js',
        fileName: () => 'main.js',
        formats: ['cjs'],
      },
      rollupOptions: {
        external: ['electron', ...builtinModules, ...builtinModules.map(m => `node:${m}`)],
      },
      commonjsOptions: {
        transformMixedEsModules: true,
      },
    },
  }),
);
