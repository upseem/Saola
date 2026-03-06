import { defineConfig } from 'vite';
import { getConfig } from '@electron-forge/plugin-vite/dist/config/vite.preload.config.js';

export default defineConfig((forgeEnv) =>
  getConfig(forgeEnv, {
    build: {
      rollupOptions: {
        output: {
          assetFileNames: '[name].[ext]',
          chunkFileNames: '[name].js',
          entryFileNames: 'preload.js',
          format: 'cjs',
          inlineDynamicImports: true,
        },
      },
    },
  }),
);
