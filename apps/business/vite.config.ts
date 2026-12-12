import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // One copy of React for the app and @dauphine-ey/ui, otherwise hooks break.
  resolve: { dedupe: ['react', 'react-dom'] },
});
