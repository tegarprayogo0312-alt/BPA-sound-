import fs from 'fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const bpaEdition =
  (process.env.VITE_APP_EDITION ?? 'v20').toLowerCase().trim() === 'v10' ? 'v10' : 'v20';
const isV10Edition = bpaEdition === 'v10';

function appVersionPlugin(): Plugin {
  const buildId = String(Date.now());
  const attachReleaseApkRoute = (middlewares: { use: (route: string, fn: (req: unknown, res: {
    statusCode: number;
    setHeader: (name: string, value: string | number) => void;
    end: (chunk?: string) => void;
  }, next: () => void) => void) => void }) => {
    middlewares.use('/release-artifacts/BPA_SOUND_SIMULATOR.apk', (_req, res, next) => {
      const apkPath = path.resolve(import.meta.dirname, 'release-artifacts', 'BPA_SOUND_SIMULATOR.apk');
      if (!fs.existsSync(apkPath)) {
        next();
        return;
      }
      const stat = fs.statSync(apkPath);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', 'attachment; filename="BPA_SOUND_SIMULATOR.apk"');
      res.setHeader('Content-Length', stat.size);
      res.setHeader('Cache-Control', 'no-store');
      fs.createReadStream(apkPath).pipe(res as unknown as NodeJS.WritableStream);
    });
    middlewares.use('/BPA_SOUND_SIMULATOR_iOS.mobileconfig', (_req, res, next) => {
      const cfgPath = path.resolve(
        import.meta.dirname,
        'public',
        'BPA_SOUND_SIMULATOR_iOS.mobileconfig'
      );
      if (!fs.existsSync(cfgPath)) {
        next();
        return;
      }
      const stat = fs.statSync(cfgPath);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/x-apple-aspen-config');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="BPA_SOUND_SIMULATOR_iOS.mobileconfig"'
      );
      res.setHeader('Content-Length', stat.size);
      res.setHeader('Cache-Control', 'no-store');
      fs.createReadStream(cfgPath).pipe(res as unknown as NodeJS.WritableStream);
    });
  };
  return {
    name: 'bpa-app-version',
    transformIndexHtml(html) {
      if (!isV10Edition) return html;
      return html
        .replace('<title>BPA SOUND SIMULATOR</title>', '<title>BPA SOUND V10</title>')
        .replace('content="BPA SOUND SIMULATOR"', 'content="BPA SOUND V10"')
        .replace('content="BPA Live Sound Simulator"', 'content="BPA SOUND V10"')
        .replace('V20.5 · ULTRA HD REAL-LIFE EDITION', 'V10.0 · EDISI STANDALONE PRO')
        .replace('BANGTO PRO AUDIO · V20.5 FULL REALISM', 'BANGTO PRO AUDIO · BPA SOUND V10');
    },
    configureServer(server) {
      server.middlewares.use('/version.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.end(JSON.stringify({buildId, edition: bpaEdition}));
      });
      attachReleaseApkRoute(server.middlewares);
    },
    configurePreviewServer(server) {
      attachReleaseApkRoute(server.middlewares);
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({buildId, edition: bpaEdition}),
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      appVersionPlugin(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/',
          name: isV10Edition ? 'BPA SOUND V10' : 'BPA Live Sound Simulator',
          short_name: isV10Edition ? 'BPA V10' : 'BPA Sound',
          description:
            'Simulator 3D Sound System Live Indonesia dengan Mixer FOH Digital, Rack DSP & Amplifier, Truk Canter BPA, dan Cek Sound Horeg.',
          theme_color: '#09090b',
          background_color: '#09090b',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          categories: ['games', 'music', 'simulation'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigateFallback: null,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,ico,svg,woff,woff2}', 'pwa-*.png', 'apple-touch-icon.png'],
          globIgnores: ['assets/aistudio/**', 'promo/**', '**/index.html'],
          runtimeCaching: [
            {
              urlPattern: ({request}) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: `bpa-pages-${bpaEdition}`,
                networkTimeoutSeconds: 2,
                expiration: {
                  maxEntries: 8,
                  maxAgeSeconds: 60 * 60 * 24,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/assets\/aistudio\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'bpa-scene-textures',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          // vite-plugin-pwa's dev SW registration relies on Vite HMR (import.meta.hot.send).
          // Disable it only when HMR is explicitly turned off via DISABLE_HMR=true.
          enabled: process.env.DISABLE_HMR !== 'true',
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      target: ['es2020', 'chrome87', 'safari14'],
      chunkSizeWarningLimit: 1800,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three/')) return 'vendor-three';
            if (id.includes('node_modules/firebase/') || id.includes('node_modules/@firebase/')) {
              return 'vendor-firebase';
            }
            if (id.includes('node_modules/lucide-react/') || id.includes('node_modules/motion/')) {
              return 'vendor-ui';
            }
          },
        },
      },
    },
    preview: {
      allowedHosts: true as const,
    },
  };
});
