import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const path = (process.env.VITE_BASE_PATH ?? env.VITE_BASE_PATH ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '');

  return {
    plugins: [react()],
    base: path ? `/${path}/` : '/',
  };
});
