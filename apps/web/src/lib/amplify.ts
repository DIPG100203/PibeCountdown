import { Amplify } from 'aws-amplify'

// Vienen de apps/web/.env.local (ese archivo NO se sube a GitHub).
const userPoolId = import.meta.env.VITE_USER_POOL_ID
const userPoolClientId = import.meta.env.VITE_USER_POOL_CLIENT_ID

/** true cuando hay datos de Cognito. Sin ellos, la app solo ofrece el modo demo. */
export const authEnabled = Boolean(userPoolId && userPoolClientId)

/** Le dice a Amplify a qué User Pool de Cognito conectarse. Se llama una vez, al arrancar. */
export function configureAmplify() {
  if (!userPoolId || !userPoolClientId) return
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
        loginWith: { email: true },
      },
    },
  })
}