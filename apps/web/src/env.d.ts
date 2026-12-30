/*
 * Tipos de las variables de entorno de Vite.
 * Solo las que empiezan con VITE_ llegan al navegador; las demás se quedan en tu máquina.
 */
interface ImportMetaEnv {
  readonly VITE_USER_POOL_ID?: string
  readonly VITE_USER_POOL_CLIENT_ID?: string
  /** Opcional: base de la API. Por defecto /api (el proxy de Vite o CloudFront). */
  readonly VITE_API_BASE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}