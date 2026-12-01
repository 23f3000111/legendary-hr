/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative paths and hash routes, so the build runs from any static host or
  // a sub-folder (GitHub Pages, Cloudflare Pages, a USB stick for a meeting).
  base: './',
  server: { port: 5181, strictPort: true },
  test: {
    // The store persists to localStorage, which Node lacks. See the setup file.
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.ts'],
  },
})
