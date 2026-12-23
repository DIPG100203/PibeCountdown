import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { confirmSignIn, fetchAuthSession, signIn, signOut } from 'aws-amplify/auth'
import type { Group } from '@pibe/shared'
import { authEnabled } from '../lib/amplify'
import { AuthContext, type AuthState, type SessionUser, type SignInResult } from './authContext'

/** Lee el usuario y sus grupos del token que Cognito entrega al iniciar sesión. */
async function readSession(): Promise<SessionUser | null> {
  const { tokens } = await fetchAuthSession()
  if (!tokens?.accessToken) return null
  const groups = (tokens.accessToken.payload['cognito:groups'] as Group[] | undefined) ?? []
  const email = (tokens.idToken?.payload.email as string | undefined) ?? ''
  return { email, groups }
}

/**
 * Guarda la sesión en un solo lugar y la comparte con toda la app mediante Context.
 * Cualquier componente puede leerla con useAuth(), sin pasarla de prop en prop.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [loading, setLoading] = useState(authEnabled)

  const refresh = useCallback(async () => {
    try {
      setUser(await readSession())
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  // Al abrir la app, revisa si ya había una sesión (Amplify la guarda en el navegador).
  // El estado se actualiza dentro de .then(), cuando Cognito responde, no de inmediato en el efecto.
  useEffect(() => {
    if (!authEnabled) return
    let cancelled = false // si el componente se desmonta antes de la respuesta, ignoramos el resultado
    readSession()
      .then((u) => !cancelled && setUser(u))
      .catch(() => !cancelled && setUser(null))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      const { isSignedIn, nextStep } = await signIn({ username: email, password })
      // Primer inicio de sesión de un invitado: Cognito exige cambiar la contraseña temporal.
      if (nextStep.signInStep === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') return 'new-password-required'
      if (!isSignedIn) throw new Error(`Paso de inicio de sesión no soportado: ${nextStep.signInStep}`)
      await refresh()
      return 'done'
    },
    [refresh],
  )

  const completeNewPassword = useCallback(
    async (newPassword: string) => {
      const { isSignedIn, nextStep } = await confirmSignIn({ challengeResponse: newPassword })
      if (!isSignedIn) throw new Error(`Paso de inicio de sesión no soportado: ${nextStep.signInStep}`)
      await refresh()
    },
    [refresh],
  )

  const queryClient = useQueryClient()
  const logout = useCallback(async () => {
    await signOut()
    setUser(null)
    queryClient.clear() // borra los datos de la API en memoria: el siguiente usuario no ve los del anterior
  }, [queryClient])

  // useMemo: el objeto solo cambia cuando cambia algo de adentro, así no se re-renderiza toda la app de más.
  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      isAdmin: Boolean(user?.groups.includes('admin')),
      signInWithPassword,
      completeNewPassword,
      logout,
    }),
    [user, loading, signInWithPassword, completeNewPassword, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}