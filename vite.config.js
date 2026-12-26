import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// This repo is a GitHub *user* site (insynchronous.github.io), so Pages
// serves it from the domain root. Base must stay '/'.
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: { manifest: true },
})
