import { Link } from 'react-router'
import { Clock } from '../features/countdown/Clock'
import { useCountdownData } from '../features/countdown/useCountdownData'
import { useAuth } from '../auth/authContext'
import { FullScreenMessage } from '../components/FullScreenMessage'

const pill = 'inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-bg2/70 px-4 text-sm backdrop-blur hover:border-mute'

/** El reloj privado: solo para quien inició sesión. Los datos vienen de la API. */
export function CountdownPage() {
  const { config, offset, isLoading, error, stale } = useCountdownData()
  const { isAdmin, logout } = useAuth()

  if (isLoading) return <FullScreenMessage title="Cargando…" />
  if (!config) {
    return (
      <FullScreenMessage
        title="No se pudo cargar el reloj"
        body={error instanceof Error ? error.message : 'Revisa tu conexión e intenta de nuevo.'}
        action={{ to: '/', label: 'Reintentar' }}
      />
    )
  }

  return (
    <Clock title={config.title} target={config.target} phase={config.phase} message={config.message} offset={offset}>
      <div className="absolute top-4 right-4 z-20 flex flex-wrap justify-end gap-2">
        {isAdmin && (
          <Link to="/admin" className={pill}>
            Panel admin
          </Link>
        )}
        <button type="button" onClick={() => void logout()} className={pill}>
          Cerrar sesión
        </button>
      </div>
      {stale && (
        <p className="absolute inset-x-0 bottom-0 z-10 bg-bg/70 py-2 text-center text-sm text-mute">
          Sin conexión: el reloj sigue corriendo con la última información.
        </p>
      )}
    </Clock>
  )
}
