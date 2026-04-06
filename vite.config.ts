import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';
import { imageStoreApi } from './server/imageStoreApi';
import { visionApi } from './server/visionApi';
import { adventureDataApi } from './server/adventureDataApi';

export default defineConfig({
  plugins: [react(), tailwindcss(), imageStoreApi(), visionApi(), adventureDataApi()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@shared': resolve(__dirname, 'shared-schemas'),
      '@config': resolve(__dirname, 'config'),
    },
  },
});
