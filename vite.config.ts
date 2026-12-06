import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the repository at /petalogic/
export default defineConfig({
  base: '/petalogic/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1500, sourcemap: false },
  test: { environment: 'jsdom', globals: true, include: ['tests/**/*.test.{ts,tsx}'] },
});
