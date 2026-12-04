import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const prefix = (process.env.SITE_BASE ?? '/kabinety/').replace(/^\/+|\/+$/g, '');

export default defineConfig({
  base: prefix ? '/' + prefix + '/' : '/',
  plugins: [react()],
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    sourcemap: false,
    target: ['es2018', 'safari13'],
    cssTarget: 'safari13',
  },
});
