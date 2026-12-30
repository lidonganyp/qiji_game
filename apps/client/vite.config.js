import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const API_TARGET = process.env.API_TARGET || 'http://localhost:3001';

export default defineConfig({
  server: {
    port: 8080,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
      // 开发态必须代理 WebSocket upgrade，否则 socket 连不上
      '/socket.io': { target: API_TARGET, ws: true, changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      input: Object.fromEntries(['index', 'idle'].map(name => [
        name, fileURLToPath(new URL('./' + name + '.html', import.meta.url)),
      ])),
    },
    outDir: 'dist',
    assetsDir: 'assets',
    chunkSizeWarningLimit: 1600,
  },
});
