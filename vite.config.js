import { defineConfig } from 'vite'
import { resolve } from 'path'

export default defineConfig({
  server: {
    port: 5173,
    hmr: { overlay: false }
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        cliente: resolve(__dirname, 'cliente.html'),
        admin: resolve(__dirname, 'admin.html'),
        parceiro: resolve(__dirname, 'parceiro.html'),
        login: resolve(__dirname, 'login.html'),
        ead: resolve(__dirname, 'ead.html'),
        player: resolve(__dirname, 'player.html')
      }
    }
  }
})