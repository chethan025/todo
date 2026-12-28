import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import bootColours from './scripts/boot-colours.js'

// Tailwind is only for the Glass look's component kit (styles/glass-kit.css);
// the app's own styles are plain CSS.
// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), bootColours()],
})
