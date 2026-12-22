import { useState } from 'react'
import { Link } from 'react-router'
import { ConfigForm } from '../features/admin/ConfigForm'
import type { ConfigInput } from '../features/admin/validateConfig'
import { demoStore, useDemoConfig } from '../features/demo/demoStore'
import { useAuth } from '../auth/authContext'

/** El panel real: solo para el grupo admin. */
export function AdminPage() {
  // Temporal: hasta el día 9 guarda en la store del demo. Después llamará a la API.
  const config = useDemoConfig()
  const { user, logout } = useAuth()
  const [notice, setNotice] = useState('')

  const save = async (value: ConfigInput) => {
    demoStore.update(value)
    setNotice('Guardado.')
  }

  return (
    <div className="min-h-svh bg-bg">
      <header className="border-b border-line bg-bg2">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-[max(5vw,16px)] py-4">
          <div>
            <h1 className="text-xl font-semibold">Panel de control</h1>
            <p className="text-sm text-mute">{user?.email}</p>
          </div>
          <nav className="flex flex-wrap gap-2">
            <Link to="/" className="inline-flex min-h-11 items-center rounded-xl border border-line bg-bg px-4 text-sm hover:border-mute">
              Ver reloj
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-line bg-bg px-4 text-sm hover:border-mute"
            >
              Cerrar sesión
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-[max(5vw,16px)] py-[clamp(24px,4vw,48px)]">
        <ConfigForm key={config.updateAt} config={config} onSave={save} notice={notice} onEdit={() => setNotice('')} />
      </main>
    </div>
  )
}