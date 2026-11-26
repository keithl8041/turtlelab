import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, '');
  const backendPort = Number(env.PORT || 3000);

  return {
    root: 'public',
    publicDir: false,
    server: {
      port: 5173,
      proxy: {
        '/api': {
          // Use the IPv4 loopback explicitly: on Windows, "localhost" resolves to ::1 first,
          // which can hit a different service (e.g. Docker/WSL) sharing the same port number.
          target: `http://127.0.0.1:${backendPort}`,
          changeOrigin: true,
        },
      },
    },
  };
});
