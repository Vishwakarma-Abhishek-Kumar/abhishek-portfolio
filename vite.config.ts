import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    // three.js lives in its own lazy chunk, loaded after the hero text paints
    chunkSizeWarningLimit: 1000,
  },
})
