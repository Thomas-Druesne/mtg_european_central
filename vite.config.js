import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// MTGTop8 n'autorise pas les appels depuis le navigateur (pas de CORS) : les decklists passent par ce relais.
// ponytail: relais présent seulement avec `npm run dev` / `vite preview` ; un hébergement statique aurait besoin
// d'une petite fonction serveur équivalente.
const mtgtop8 = {
  '/mtgtop8': {
    target: 'https://www.mtgtop8.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/mtgtop8/, ''),
    headers: { 'User-Agent': 'MTG-European-Central/1.0' },
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: mtgtop8 },
  preview: { proxy: mtgtop8 },
})
