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

function guardAdminPages(server) {
  server.middlewares.use(async (req, res, next) => {
    let requestPath;
    try {
      requestPath = decodeURIComponent(req.url.split('?')[0]).replace(/\\/g, '/');
    } catch {
      return next();
    }
    if (!/^\/+admin(?:\/|$)/i.test(requestPath)) return next();
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (req.headers.cookie && ['GET', 'HEAD'].includes(req.method)) {
      try {
        const check = await fetch('http://127.0.0.1:5050/admin/__access', {
          headers: { cookie: req.headers.cookie },
          signal: AbortSignal.timeout(2000)
        });
        if (check.status === 204) return next();
      } catch {
        // An unavailable backend cannot authorize an admin page.
      }
    }
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Không tìm thấy trang.');
  });
}

export default defineConfig({
  plugins: [
    react(),
    { name: 'policy-pages', configureServer: servePolicyPages, configurePreviewServer: servePolicyPages },
    { name: 'admin-page-access', configureServer: guardAdminPages, configurePreviewServer: guardAdminPages }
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
