import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  root: 'examples/standalone',
  server: {
    https: true,
    port: 3000,
    strictPort: true,
    hmr: {
      port: 3000
    }
  },
  plugins: [
    basicSsl()
  ],
  build: {
    outDir: 'dist/standalone',
    rollupOptions: {
      input: {
        app: 'examples/standalone/index.html'
      }
    }
  }
});
