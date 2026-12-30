import { fetchAuthSession } from 'aws-amplify/auth'
import type { z } from 'zod'
import {
  CountdownConfigSchema,
  ResendInviteSchema,
  TimeResponseSchema,
  UserSummarySchema,
  UsersResponseSchema,
  type InviteUser,
  type UpdateCountdown,
} from '@pibe/shared'

/** En desarrollo Vite redirige /api a API Gateway; en la página publicada lo hace CloudFront. */
const BASE = import.meta.env.VITE_API_BASE ?? '/api'

export class ApiError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** El token de Cognito de la sesión actual. Amplify lo renueva solo cuando está por expirar. */
async function authHeader(): Promise<Record<string, string>> {
  const { tokens } = await fetchAuthSession()
  const token = tokens?.idToken?.toString()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

/** fetch + token + validación de la respuesta con zod. */
async function request<S extends z.ZodType>(schema: S, path: string, init: RequestInit & { auth?: boolean } = {}): Promise<z.infer<S>> {
  const { auth = true, ...rest } = init
  const res = await fetch(`${BASE}${path}`, {
    ...rest,
    headers: {
      ...(rest.body ? { 'content-type': 'application/json' } : {}),
      ...(auth ? await authHeader() : {}),
    },
  })

  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { message?: string } | null
    const fallback = res.status === 401 ? 'Tu sesión expiró. Vuelve a iniciar sesión.' : 'Algo salió mal. Intenta de nuevo.'
    throw new ApiError(res.status, data?.message ?? fallback)
  }
  // Validamos lo que llega: si la API y el front no coinciden, el error aparece aquí, claro y temprano.
  return schema.parse(await res.json())
}

export const api = {
  getTime: () => request(TimeResponseSchema, '/time', { auth: false }),
  getCountdown: () => request(CountdownConfigSchema, '/countdown'),
  putCountdown: (body: UpdateCountdown) => request(CountdownConfigSchema, '/countdown', { method: 'PUT', body: JSON.stringify(body) }),

  // Invitados (solo admin)
  listUsers: () => request(UsersResponseSchema, '/users').then((r) => r.users),
  inviteUser: (body: InviteUser) => request(UserSummarySchema, '/users', { method: 'POST', body: JSON.stringify(body) }),
  resendInvite: (email: string) =>
    request(ResendInviteSchema, '/users/resend', { method: 'POST', body: JSON.stringify({ email }) }),
  setUserEnabled: (username: string, enabled: boolean) =>
    request(UserSummarySchema.pick({ username: true, enabled: true }), `/users/${encodeURIComponent(username)}`, { method: 'PATCH', body: JSON.stringify({ enabled }) }),
}
