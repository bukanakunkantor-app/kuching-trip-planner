import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Support both Vite (VITE_*) and Vercel Supabase Integration (NEXT_PUBLIC_*) env vars
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
});
