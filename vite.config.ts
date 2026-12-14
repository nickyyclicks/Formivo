import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Builds to /dist as plain static files (for Hostinger shared hosting).
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist', sourcemap: false, chunkSizeWarningLimit: 900 },
});
