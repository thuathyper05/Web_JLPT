import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const policyRoute = /^\/(terms|privacy|payment|data-deletion|complaints)\/?(?=\?|$)/;

function servePolicyPages(server) {
  server.middlewares.use((req, _res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') {
      req.url = req.url.replace(policyRoute, '/policies/$1.html');
    }
    next();
  });
}

export default defineConfig({
  plugins: [
    react(),
    { name: 'policy-pages', configureServer: servePolicyPages, configurePreviewServer: servePolicyPages }
  ],
  define: {
    __APP_VERSION__: JSON.stringify('1.3'),
    __BUILD_TIME__: Date.now(),
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '^/forum(?:/.*)?(?:$|[?])': 'http://127.0.0.1:5050',
      '/api': {
        target: 'http://127.0.0.1:5050',
        changeOrigin: true,
        secure: false,
      }
    }
  }
});
