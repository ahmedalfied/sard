import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const processEnv =
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};

export default defineConfig(({ command }) => ({
  plugins: [react()],
  // GitHub Pages project sites are served from /<repository>/. The deploy
  // workflow overrides this automatically; local builds default to /sard/.
  base: processEnv.VITE_BASE_PATH ?? (command === 'build' ? '/sard/' : '/'),
  server: {
    port: 5173,
    open: false,
  },
}));
