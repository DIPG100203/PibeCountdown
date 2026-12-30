import { useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ConfigForm } from '../features/admin/ConfigForm'
import { UsersPanel } from '../features/admin/UsersPanel'
import type { ConfigInput } from '../features/admin/validateConfig'
import { api } from '../api/client'
import { useAuth } from '../auth/authContext'
import { FullScreenMessage } from '../components/FullScreenMessage'

/** El panel real: solo para el grupo admin. Lee y guarda en la API. */
export function AdminPage() {
  const { user, logout } = useAuth()
  const queryClient = useQueryClient()
  const [notice, setNotice] = useState('')

  // Misma queryKey que el reloj: comparten la caché, así que al guardar, el reloj ya tiene el dato nuevo.
  const config = useQuery({ queryKey: ['countdown'], queryFn: api.getCountdown })

  const save = useMutation({
    mutationFn: api.putCountdown,
    onSuccess: (saved) => {
      queryClient.setQueryData(['countdown'], saved) // actualiza la caché con lo que respondió la API
      setNotice('Guardado. Tus invitados lo verán en máximo 30 segundos.')
    },
  })

  if (config.isLoading) return <FullScreenMessage title="Cargando…" />
  if (!config.data) {
    return (
      <FullScreenMessage
        title="No se pudo cargar la configuración"
        body={config.error instanceof Error ? config.error.message : undefined}
        action={{ to: '/admin', label: 'Reintentar' }}
      />
    )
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

      <main className="mx-auto grid max-w-[1240px] gap-8 px-[max(5vw,16px)] py-[clamp(24px,4vw,48px)]">
        <ConfigForm
          key={config.data.updateAt}
          config={config.data}
          onSave={async (value: ConfigInput) => {
            await save.mutateAsync(value) // si la API responde error, el formulario lo muestra
          }}
          notice={notice}
          onEdit={() => setNotice('')}
        />
        <UsersPanel />
      </main>
    </div>
  )
}
