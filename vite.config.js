import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import csp from './infra/csp.json' with { type: 'json' };
// `npm run preview` usa a mesma CSP da produção, para o bloqueio aparecer aqui e não no ar.
const proxy = { '/tiles': { target: 'https://maps.vsoller.com.br', changeOrigin: true } }; // em casa, os blocos vêm do site no ar
export default defineConfig({
  server: { proxy },
  plugins: [react()],
  preview: { proxy, headers: { 'Content-Security-Policy': Object.entries(csp).map(([k, v]) => `${k} ${v}`).join('; ') } },
});
