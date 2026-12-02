// Фронтенд работает как SPA. Запросы к API идут через /api (прокси на NestJS),
// поэтому cookie с токенами живут на одном origin и CORS не нужен.
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,
  devtools: { enabled: false },
  css: ['~/assets/main.css'],
  devServer: { port: 3001 },
  routeRules: {
    '/api/**': { proxy: `${process.env.API_URL ?? 'http://localhost:3000'}/**` },
  },
  app: {
    head: {
      title: 'Финансы',
      htmlAttrs: { lang: 'ru' },
      link: [
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&display=swap',
        },
      ],
    },
  },
})
