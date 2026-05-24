import { defineConfig } from 'vite';
import { existsSync, writeFileSync, readFileSync } from 'fs';
import { resolve } from 'path';

function handleAppJsPlugin() {
  return {
    name: 'handle-app-js',
    apply: 'build',
    enforce: 'pre',
    transformIndexHtml(html) {
      return html.replace(/<script src="app\.js"><\/script>/g, '');
    },
    closeBundle() {
      const distDir = resolve(__dirname, 'dist');
      const filePath = resolve(distDir, 'index.html');
      if (existsSync(filePath)) {
        var content = readFileSync(filePath, 'utf-8');
        if (content.indexOf('fontawesome') === -1) {
          content = content.replace('</head>', '<link rel="stylesheet" href="/node_modules/@fortawesome/fontawesome-free/css/all.min.css">\n</head>');
          writeFileSync(filePath, content);
          console.log('✓ injected FontAwesome local CSS');
        }
      }
    }
  };
}

export default defineConfig({
  root: '.',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: {
        main: './index.html'
      },
      output: {
        manualChunks: {
          'chartjs': ['chart.js'],
          'tesseract': ['tesseract.js']
        }
      }
    }
  },
  server: {
    port: 3000,
    open: true
  },
  plugins: [
    handleAppJsPlugin(),
    {
      name: 'pwa-content-type',
      configureServer(server) {
        server.middlewares.use(function(req, res, next) {
          if (req.url === '/manifest.json') {
            res.setHeader('Content-Type', 'application/manifest+json');
          }
          if (req.url === '/sw.js') {
            res.setHeader('Service-Worker-Allowed', '/');
          }
          next();
        });
      }
    }
  ]
});