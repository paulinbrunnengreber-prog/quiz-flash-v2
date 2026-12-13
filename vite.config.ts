import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    tailwindcss(),
    ...(command === 'build'
      ? [
          VitePWA({
            registerType: 'autoUpdate',
            includeAssets: [
              'icon.svg',
              'apple-touch-icon.png',
              'pwa-192x192.png',
              'pwa-512x512.png',
            ],
            manifest: {
              id: '/',
              name: 'QuizFlash — Un univers à apprendre',
              short_name: 'QuizFlash',
              description:
                'QuizFlash : quiz, flashcards, mes cours et défis entre amis de la 6e à la terminale. Un univers à apprendre.',
              theme_color: '#13153A',
              background_color: '#08091A',
              display: 'standalone',
              start_url: '/',
              scope: '/',
              lang: 'fr',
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
              maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
              globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,jpg}'],
              globIgnores: ['**/bank/shards/**'],
              navigateFallbackDenylist: [/^\/__/, /^\/api\//],
              runtimeCaching: [
                {
                  urlPattern: /\/bank\/.*\.json$/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'quizflash-bank-shards',
                    expiration: {
                      maxEntries: 25,
                      maxAgeSeconds: 60 * 60 * 24 * 14,
                    },
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                  },
                },
              ],
            },
            devOptions: {
              enabled: false,
            },
          }),
        ]
      : []),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          icons: ['lucide-react'],
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
    watch: {
      ignored: [
        '**/public/bank/**',
        '**/dev-dist/**',
        '**/dist/**',
        '**/.git/**',
        '**/.aistudio/**',
      ],
    },
  },
}));
