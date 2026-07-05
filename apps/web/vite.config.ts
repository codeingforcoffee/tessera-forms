import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // 本地联调的标准姿势：前端只请求同源 /api，由 dev server 代理到 BFF。
    // 好处：没有 CORS、没有环境判断，代码里永远写相对路径 /api/...
    // 生产环境等价物是网关/CDN 的路由规则。
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
