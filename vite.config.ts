import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // 页面使用 HashRouter，资源使用相对路径：
  // 同一份 dist 可放在 /linkvault/ 或自定义域名根目录。
  base: './',
})