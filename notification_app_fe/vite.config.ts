import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    server: {
      port: 3000,
      strictPort: true,
      proxy: {
        '/evaluation-service': {
          target: 'http://20.207.122.201',
          changeOrigin: true,
          secure: false,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              if (env.VITE_TOKEN) {
                proxyReq.setHeader('Authorization', `Bearer ${env.VITE_TOKEN}`);
              }
            });
          },
        },
      },
    },
  };
});
