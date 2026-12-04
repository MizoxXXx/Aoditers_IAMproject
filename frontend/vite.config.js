import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    host: 'localhost',
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8081',
        changeOrigin: false
      },
      '/oauth2': {
        target: 'http://localhost:8081',
        changeOrigin: false
      },
      '/login': {
        target: 'http://localhost:8081',
        changeOrigin: false
      },
      '/logout': {
        target: 'http://localhost:8081',
        changeOrigin: false
      }
    }
  }
})
