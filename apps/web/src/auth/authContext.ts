import { createContext, useContext } from "react";
import type { Group } from "@pibe/shared";

export type SessionUser = { email: string; groups: Group[] }

/** Resultado de iniciar sesión: listo, o Cognito pide cambiar la contraseña temporal. */
export type SignInResult = 'done' | 'new-password-required'

export type AuthState = {
    user: SessionUser | null
     /** true mientras revisamos si ya había una sesión guardada. */
     loading: boolean
     isAdmin: boolean
     signInWithPassword: (email: string, password: string) => Promise<SignInResult>
     completeNewPassword: (newPassword: string) => Promise<void>
     logout: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

/** Lee la sesión desde cualquier componente que esté dentro de <AuthProvider>. */
export function useAuth(): AuthState {
    const ctx = useContext(AuthContext)
    if(!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')
    return ctx
}