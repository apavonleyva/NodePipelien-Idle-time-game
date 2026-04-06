import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { adventureDataPlugin } from './vite-plugin-adventure-data'

export default defineConfig({
  plugins: [react(), adventureDataPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
