import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import type { Group } from '@pibe/shared'
import { useAuth } from './authContext'
import { FullScreenMessage } from '../components/FullScreenMessage'

/*
 * Ojo: estas guardias son solo para la experiencia de usuario (no mostrar pantallas que no te tocan).
 * La seguridad real estará en la API (día 9): aunque alguien se brinque el front,
 * la API rechazará cualquier petición sin un token válido del grupo correcto.
 */

/** Si no hay sesión, manda a /login y recuerda a dónde querías ir. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <FullScreenMessage title="Cargando…" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

/** Si el usuario no pertenece al grupo, muestra un aviso en lugar de la página. */
export function RequireRole({ role, children }: { role: Group; children: ReactNode }) {
  const { user } = useAuth()
  if (!user?.groups.includes(role)) {
    return (
      <FullScreenMessage
        title="No tienes acceso a esta sección"
        body="Tu cuenta no tiene permisos de administrador."
        action={{ to: '/', label: 'Volver al reloj' }}
      />
    )
  }
  return children
}