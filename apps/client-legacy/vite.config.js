import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  base: './',
  // 把 client/assets 作为静态资源根目录，构建时整目录拷贝到 dist，
  // 保证线上（server.js 托管 dist）与开发环境都能以 /images/... 访问素材
  publicDir: 'assets',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: {
          pixi: ['pixi.js'],
        },
      },
    },
  },
  server: {
    port: 8080,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
