// frontend/vite.config.js
//
// Configuración de Vite. Agregamos el plugin de Tailwind CSS
// (la nueva forma recomendada para Tailwind v4, sin necesidad
// de archivos postcss.config.js / tailwind.config.js separados).

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],
  server: {
    port: 5173 // puerto por defecto, debe coincidir con CORS del backend
  }
})  