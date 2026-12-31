/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

/**
 * LinkedIn y WhatsApp solo aceptan la imagen de vista previa con la URL completa (https://…/og.png).
 * Esta mini extensión cambia __SITE_URL__ en index.html por VITE_SITE_URL (de .env.production).
 * Si no está definida, queda una ruta relativa: funciona en el navegador, pero sin vista previa.
 */
function siteUrl(url = ''): Plugin {
  const base = url.trim().replace(/\/+$/, '')
  return {
    name: 'site-url',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', base),
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Lee .env.local también para las variables SIN prefijo VITE_ (estas no llegan al navegador).
  const env = loadEnv(mode, process.cwd(), '')

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react(), tailwindcss(), siteUrl(env.VITE_SITE_URL)],
    server: {
      // En desarrollo, /api/* se reenvía a API Gateway. El navegador cree que todo es el mismo sitio,
      // así no hace falta configurar CORS. En la página publicada, CloudFront hace lo mismo.
      proxy: env.API_PROXY_TARGET
        ? {
            '/api': {
              target: env.API_PROXY_TARGET,
              changeOrigin: true,
              rewrite: (path) => path.replace(/^\/api/, ''),
            },
          }
        : undefined,
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  }
})
