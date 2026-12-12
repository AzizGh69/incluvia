import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { installable } from '../../tools/pwa/plugin';

const app = installable({
  name: 'Dauphine-Ey : espace établissement',
  shortName: 'Dauphine-Ey Pro',
  description: 'Vos demandes, votre rapport et vos avis.',
  color: '#124366',
  icon: 'business',
});

export default defineConfig({
  plugins: [react(), tailwindcss(), app],
  // One copy of React for the app and @dauphine-ey/ui, otherwise hooks break.
  resolve: { dedupe: ['react', 'react-dom'] },
});
