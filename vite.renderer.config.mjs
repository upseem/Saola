import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { getConfig } from '@electron-forge/plugin-vite/dist/config/vite.renderer.config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig((forgeEnv) =>
  getConfig(forgeEnv, {
    plugins: [react()],
    root: path.resolve(__dirname, 'src/renderer'),
    build: {
      outDir: path.resolve(__dirname, '.vite/renderer/main_window'),
    },
  }),
);
