import { Amplify } from 'aws-amplify'
import { z } from 'zod'

/** Los dos datos de Cognito que necesita el front. No son secretos: identifican a tu User Pool. */
const ConfigSchema = z.object({
  userPoolId: z.string().min(1),
  userPoolClientId: z.string().min(1),
})
export type RuntimeConfig = z.infer<typeof ConfigSchema>

/**
 * true cuando hay datos de Cognito. Sin ellos, la app solo ofrece el modo demo.
 * Se fija en configureAmplify(), que main.tsx espera ANTES de cargar la app.
 */
export let authEnabled = false

/** Revisa que la configuración tenga los dos ids. */
export function parseConfig(value: unknown): RuntimeConfig | null {
  const parsed = ConfigSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

/**
 * De dónde salen los ids de Cognito:
 *  - En tu máquina (npm run dev): de apps/web/.env.local, que NO se sube a GitHub.
 *  - En la página publicada: de /config.json, que genera CDK al desplegar con los ids de ese stack.
 *    Así el mismo build sirve para dev y prod sin recompilar.
 */
async function loadConfig(): Promise<RuntimeConfig | null> {
  // Solo en `npm run dev`. Ojo: Vite también lee .env.local al hacer el build, así que sin este
  // `if` la página publicada usaría los ids de TU .env.local (dev) en lugar de los de config.json.
  if (import.meta.env.DEV) {
    const fromEnv = parseConfig({
      userPoolId: import.meta.env.VITE_USER_POOL_ID,
      userPoolClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID,
    })
    if (fromEnv) return fromEnv
  }

  try {
    const res = await fetch('/config.json', { cache: 'no-store' })
    return res.ok ? parseConfig(await res.json()) : null
  } catch {
    return null // sin red o sin archivo: queda el modo demo
  }
}

/** Le dice a Amplify a qué User Pool de Cognito conectarse. Se llama una vez, al arrancar. */
export async function configureAmplify() {
  const config = await loadConfig()
  if (!config) return
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: config.userPoolId,
        userPoolClientId: config.userPoolClientId,
        loginWith: { email: true },
      },
    },
  })
  authEnabled = true
}
