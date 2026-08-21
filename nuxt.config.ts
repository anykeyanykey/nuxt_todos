export default defineNuxtConfig({
  compatibilityDate: '2026-08-21',

  // SPA: Nitro still runs, but only to serve the app shell and /api.
  ssr: false,

  $development: {
    devtools: { enabled: true },
  },

  $production: {
    // DevTools is a dev-only payload; keep it off in the production config too.
    devtools: { enabled: false },
    sourcemap: { client: false, server: true },
    nitro: {
      compressPublicAssets: true,
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      // viewport-fit=cover lets env(safe-area-inset-*) reach the notch/home indicator.
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
      title: 'Nuxt TODO',
      titleTemplate: '%s · Nuxt TODO',
      meta: [
        { name: 'theme-color', content: '#0f1115' },
        { name: 'color-scheme', content: 'dark' },
      ],
    },
  },

  css: ['~/assets/styles/main.scss'],

  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
      },
    },
  },

  runtimeConfig: {
    // Server-only, overridden by NUXT_API_SECRET
    apiSecret: '',
    public: {
      // Overridden by NUXT_PUBLIC_*
      appName: 'Nuxt TODO',
      locale: 'ru',
      // Relative by default: same origin as the app shell.
      apiBase: '/api',
    },
  },
})
