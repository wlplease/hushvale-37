import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('@farcaster')) return 'farcaster';
            if (id.includes('@firebase/firestore') || id.includes('/firebase/firestore')) return 'firebase-firestore';
            if (id.includes('@firebase/auth') || id.includes('/firebase/auth')) return 'firebase-auth';
            if (id.includes('@firebase/app') || id.includes('/firebase/app')) return 'firebase-app';
            if (id.includes('viem') || id.includes('@noble') || id.includes('ox/')) return 'web3';
            if (id.includes('react') || id.includes('scheduler')) return 'react';
            if (id.includes('lucide-react')) return 'icons';
          }
        },
      },
    },
  },
});
