import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // XP.css contains selectors (`::before:not(...)`) that Lightning CSS refuses to re-minify.
    // The library stylesheets ship pre-minified, so skipping the second pass costs little.
    cssMinify: false,
  },
})
