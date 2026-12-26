import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// No GitHub Pages o app fica em /<nome-do-repositorio>/. O workflow passa BASE_PATH.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['musubi-bandeira.svg', 'musubi-bandeira-180.png'],
      manifest: {
        name: 'Japão em Família',
        short_name: 'Japão',
        description: 'Guia de bolso da viagem ao Japão',
        lang: 'pt-BR',
        theme_color: '#F4F6FB',
        background_color: '#F4F6FB',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        // Trocar o desenho exige trocar o nome do arquivo: o Chrome só oferece o ícone novo quando o endereço muda.
        icons: [
          { src: 'musubi-bandeira-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'musubi-bandeira-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'musubi-bandeira-recorte-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,wasm,css,html,svg,png,woff2}'],
        navigateFallback: `${base}index.html`,
        runtimeCaching: [
          {
            // Fotos ilustrativas dos pratos (Wikipédia): ficam no aparelho para ver sem internet.
            urlPattern: /^https:\/\/(en|pt)\.wikipedia\.org\/api\/rest_v1\/page\/summary\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'fotos-pratos-resumos',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: /^https:\/\/(upload|thumb)\.wikimedia\.org\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'fotos-pratos',
              expiration: { maxEntries: 250, maxAgeSeconds: 60 * 60 * 24 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
});
