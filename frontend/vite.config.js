import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  plugins: [tailwindcss()],
  server: { port: 5173, proxy: { '/graphql': 'http://127.0.0.1:4000', '/attachments': 'http://127.0.0.1:4000' } },
  preview: { port: 4173, proxy: { '/graphql': 'http://127.0.0.1:4000', '/attachments': 'http://127.0.0.1:4000' } }
});
