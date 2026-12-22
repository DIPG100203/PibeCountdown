import { Link } from 'react-router'
import { Clock } from '../features/countdown/Clock'
import { useDemoConfig } from '../features/demo/demoStore'
import { useAuth } from '../auth/authContext'

const pill = 'inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-bg2/70 px-4 text-sm backdrop-blur hover:border-mute'

/** El reloj privado: solo para quien inició sesión. */
export function CountdownPage() {
  // Temporal: hasta el día 9 usa los datos del demo. Después vendrán de la API.
  const config = useDemoConfig()
  const { isAdmin, logout } = useAuth()

  return (
    <Clock title={config.title} target={config.target} phase={config.phase} message={config.message}>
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
    </Clock>
  )
}