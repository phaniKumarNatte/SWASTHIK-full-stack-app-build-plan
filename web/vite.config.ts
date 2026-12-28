import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const api = 'http://127.0.0.1:4000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Same-origin in development, so HttpOnly auth cookies behave as in production.
  server: { proxy: { '/api': api, '/health': api } },
  test: { environment: 'jsdom', setupFiles: './src/test-setup.ts' },
});
