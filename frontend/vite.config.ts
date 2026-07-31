import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: true },
      // NOTE: /admin and /dashboard are NOT proxied — they are client-side React routes.
      // Only attackers hitting the backend directly see bait for these paths.
      '^/(\\.env|\\.git|\\.aws|\\.svn|\\.hg|\\.htaccess|\\.htpasswd|\\.DS_Store|\\.npmrc|\\.yarnrc|\\.dockerignore|\\.well-known|administrator|wp-admin|wp-content|wp-includes|wp-json|wp-login|wordpress|joomla|drupal|magento|cpanel|panel|config\\.(php|json)|configuration|settings|backup|db|dump|credentials|monitoring|grafana|kibana|jenkins|phpmyadmin|phpinfo|debug|actuator|server-status|robots|sitemap|security|crossdomain|swagger|graphql|sql|mysql|database|mongo|redis|elasticsearch|test|tests|dev|tmp|staging|Dockerfile|docker-compose|error|access|etc)(\\/|\\.|$)': { target: 'http://localhost:4000', changeOrigin: true },
    },
  },
});
