import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Frontend runs on 5050 (the API runs on 7777).
export default defineConfig({
  plugins: [react()],
  server: { port: 5050, strictPort: true },
  preview: { port: 5050, strictPort: true },
  test: { environment: 'jsdom' },
});
