import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ base: process.env.VITE_PAGES === 'true' ? '/APIIIII/' : '/', plugins: [react()], server: { port: 5173, strictPort: true, proxy: { '/api': 'http://127.0.0.1:3000' } } });
