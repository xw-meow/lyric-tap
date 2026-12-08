import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function normalizeBase(value: string | undefined) {
  const raw = value?.trim()
  if (!raw || raw === '/') return '/'
  return `/${raw.replace(/^\/+|\/+$/g, '')}/`
}

export default defineConfig({
  base: normalizeBase(process.env.VITE_BASE),
  plugins: [react()],
  server: { port: 4173 },
})
