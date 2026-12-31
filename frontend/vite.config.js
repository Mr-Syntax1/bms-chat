import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '', 'VITE_')
  const API_URL = env.VITE_API_URL || 'http://localhost:3000'

  return {
    plugins: [
      react(),
      tailwindcss(),

      nodePolyfills({
        exclude: ['@ably/pubsub-device', '@ably/pubsub-core']
      }),

      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'sounds/phone/NOTIF.mp3',
          'fonts/vazirmatn/Vazirmatn-Regular.woff2',
          'fonts/vazirmatn/Vazirmatn-Medium.woff2',
          'fonts/vazirmatn/Vazirmatn-Bold.woff2',
          'NeonPurpleBMSCosmicWelcomeBanner.webp',
          'avatars/red.webp',
          'avatars/orange.webp',
          'avatars/yellow.webp',
          'avatars/green.webp',
          'avatars/teal.webp',
          'avatars/blue.webp',
          'avatars/indigo.webp',
          'avatars/purple.webp',
          'avatars/pink.webp',
          'avatars/slate.webp',
        ],

        devOptions: {
          enabled: true,
          type: 'module',
          navigateFallback: 'index.html'
        },

        manifest: {
          name: 'BMS Chat',
          short_name: 'BMS',
          description: 'با دوستان خود در اتاق‌های عمومی و خصوصی چت کنید. تماس تصویری، بازی سه‌بعدی و امکانات بیشتر.',
          theme_color: '#6366f1',
          background_color: '#0f172a',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          lang: 'fa',
          dir: 'rtl',
          orientation: 'any',
          categories: ['social', 'communication'],

          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any maskable'
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable'
            }
          ]
        },

        workbox: {
          // فقط فایل‌های سبک و ضروری اپلیکیشن کش می‌شوند؛ صداها و مدل‌های بازی
          // (حدود ۱۱ + ۲۸ مگابایت) از precache اولیه حذف می‌شوند.
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],

          // دیکودر Draco، مدل‌ها، صداهای بازی و push-sw.js نباید توسط SW اصلی precache شوند
          globIgnores: [
            'draco/**',
            'game-models/**',
            'sounds/**',
            'Glossy BMS Mascot Chat Logo.png',
            'push-sw.js',
            '**/*.mp3',
            '**/*.m4a',
            '**/*.wav',
            '**/*.ogg',
            '**/*.wasm',
            '**/*.glb',
            '**/*.gltf',
          ],

          // فیلتر نهایی: چانک‌های سنگین و غیرضروری (بازی، Three.js، LiveKit، پیام‌رسان Emoji)
          // از precache اولیه کنار گذاشته می‌شوند تا نصب SW سبک بماند.
          manifestTransforms: [
            async (entries) => {
              const dropPatterns = [
                /^(sounds|game-models|draco)\//,
                /^Glossy BMS Mascot Chat Logo\.png$/,
                /^assets\/(three|livekit|GameOverlay|GameCanvas|CampsiteBrowser|EmojiPickerPanel)-/,
                /\.(mp3|m4a|wav|ogg|wasm|glb|gltf)$/i,
              ];
              const manifest = entries.filter((entry) => {
                const url = String(entry.url || '');
                if (url === 'sounds/phone/NOTIF.mp3') return true;
                return !dropPatterns.some((re) => re.test(url));
              });
              return { manifest, warnings: [] };
            },
          ],

          // فایل‌های اختیاری (صدا/مدل بازی) فقط هنگام استفاده در Runtime کش می‌شوند
          runtimeCaching: [
            {
              urlPattern: ({ url }) => /\/(sounds|game-models|draco)\//.test(url.pathname),
              handler: 'CacheFirst',
              options: {
                cacheName: 'bms-optional-media',
                expiration: { maxEntries: 40, maxAgeSeconds: 7 * 24 * 60 * 60 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],

          // افزودن هندلر پوش (web-push) به Service Worker تولیدشده
          importScripts: ['push-sw.js'],

          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        }
      })
    ],

    define: {
      'process.env.NODE_ENV': JSON.stringify(mode),
    },

    optimizeDeps: {
      include: ['@ably/pubsub-device'],
    },

    server: {
      port: 5001,
      host: '0.0.0.0',
      proxy: {
        '/auth': { target: API_URL, changeOrigin: true },
        '/upload': { target: API_URL, changeOrigin: true },
        '/api': { target: API_URL, changeOrigin: true },
      },
    },

    preview: {
      port: 5000
    },

    //  بهینه‌سازی Code Splitting با تابع (سازگار با Rolldown)
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            // مسیرها در ویندوز ممکن است بک‌اسلش باشند؛ برای تطبیق دقیق نرمال‌سازی می‌کنیم
            const norm = String(id).replace(/\\/g, '/');
            if (!norm.includes('/node_modules/')) return undefined;

            // فقط هسته‌ی React/router در چانک پایدار vendor قرار می‌گیرد.
            // three/livekit/ably نباید manualChunk جدا داشته باشند؛ چون Rolldown
            // ماژول‌های مشترک را داخل همان چانک سنگین می‌گذارد و باعث
            // modulepreload و دانلود اولیه‌ی Three.js/LiveKit می‌شود.
            // این وابستگی‌ها با مرز dynamic import خودشان به‌صورت lazy split می‌شوند.
            if (/\/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@remix-run\/router)\//.test(norm)) {
              return 'vendor';
            }
            return undefined;
          }
        }
      }
    }
  };
})