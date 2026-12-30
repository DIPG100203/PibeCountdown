import type { UserSummary } from '@pibe/shared'

export type StatusTone = 'ok' | 'pending' | 'off'

/** Traduce el estado de Cognito a algo que se entienda en el panel. */
export function userStatus(user: Pick<UserSummary, 'status' | 'enabled'>): { label: string; tone: StatusTone } {
  if (!user.enabled) return { label: 'Desactivado', tone: 'off' }
  if (user.status === 'FORCE_CHANGE_PASSWORD') return { label: 'Invitación pendiente', tone: 'pending' }
  if (user.status === 'CONFIRMED') return { label: 'Activo', tone: 'ok' }
  return { label: user.status, tone: 'pending' }
}
