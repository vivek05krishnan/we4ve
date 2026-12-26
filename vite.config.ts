import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
  },
  ssr: {
    noExternal: ['react-router', 'react-router-dom', 'framer-motion', 'lucide-react'],
  },
});
