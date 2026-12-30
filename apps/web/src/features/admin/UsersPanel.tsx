import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { InviteUserSchema, type Group, type UserSummary } from '@pibe/shared'
import { api } from '../../api/client'
import { useAuth } from '../../auth/authContext'
import { Button, Card, Field, Input, Select } from '../../components/ui'
import { formatDateTime } from '../../lib/dates'
import { userStatus, type StatusTone } from './userStatus'

const TONE: Record<StatusTone, string> = {
  ok: 'border-glow/40 text-glow',
  pending: 'border-line text-mute',
  off: 'border-red-400/40 text-red-400',
}

/** Invitar personas y controlar quién puede entrar. Todo pasa por la API; Cognito manda el correo. */
export function UsersPanel() {
  const { user: me } = useAuth()
  const queryClient = useQueryClient()
  const users = useQuery({ queryKey: ['users'], queryFn: api.listUsers })

  const [email, setEmail] = useState('')
  const [group, setGroup] = useState<Group>('viewer')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  const invite = useMutation({
    mutationFn: api.inviteUser,
    onSuccess: (created) => {
      setEmail('')
      setNotice(`Invitación enviada a ${created.email}. Le llegará un correo con su contraseña temporal.`)
      void queryClient.invalidateQueries({ queryKey: ['users'] }) // recarga la lista
    },
    onError: (err) => setFormError(err.message),
  })

  const toggle = useMutation({
    mutationFn: ({ username, enabled }: { username: string; enabled: boolean }) => api.setUserEnabled(username, enabled),
    // Actualizamos la lista en la caché sin esperar otra petición.
    onSuccess: ({ username, enabled }) => {
      queryClient.setQueryData<UserSummary[]>(['users'], (list) => list?.map((u) => (u.username === username ? { ...u, enabled } : u)))
    },
  })

  const resend = useMutation({
    mutationFn: api.resendInvite,
    onSuccess: ({ email }) => setNotice(`Invitación reenviada a ${email}, con una contraseña temporal nueva.`),
  })

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    setNotice('')
    // Mismo esquema que usa la Lambda: el error aparece aquí sin ir a la red.
    const parsed = InviteUserSchema.safeParse({ email, group })
    if (!parsed.success) return setFormError(parsed.error.issues[0]?.message ?? 'Datos inválidos')
    setFormError('')
    invite.mutate(parsed.data)
  }

  return (
    <Card title="Invitados" aside={users.data && <span className="text-sm text-mute">{users.data.length} en total</span>}>
      <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-[1fr_200px_auto] sm:items-start">
        <Field label="Correo" htmlFor="invite-email" error={formError}>
          <Input
            id="invite-email"
            type="email"
            autoComplete="off"
            placeholder="amigo@correo.com"
            value={email}
            aria-invalid={Boolean(formError)}
            onChange={(e) => {
              setEmail(e.target.value)
              setFormError('')
              setNotice('')
            }}
          />
        </Field>
        <Field label="Permiso" htmlFor="invite-group">
          <Select id="invite-group" value={group} onChange={(e) => setGroup(e.target.value as Group)}>
            <option value="viewer">Solo ver el reloj</option>
            <option value="admin">Administrador</option>
          </Select>
        </Field>
        <Button type="submit" variant="primary" disabled={invite.isPending} className="sm:mt-7">
          {invite.isPending ? 'Enviando…' : 'Invitar'}
        </Button>
      </form>
      <p role="status" className="mt-2 min-h-6 text-sm text-glow">
        {notice}
      </p>

      <div className="mt-4 border-t border-line pt-4">
        {users.isLoading && <p className="text-mute">Cargando invitados…</p>}
        {users.error && <p className="text-red-400">{users.error.message}</p>}
        {toggle.error && <p className="mb-3 text-sm text-red-400">{toggle.error.message}</p>}
        {resend.error && <p className="mb-3 text-sm text-red-400">{resend.error.message}</p>}

        <ul className="divide-y divide-line">
          {users.data?.map((u) => {
            const status = userStatus(u)
            const isMe = u.email === me?.email
            const busy = toggle.isPending && toggle.variables?.username === u.username
            return (
              <li key={u.username} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {u.email} {isMe && <span className="text-sm text-mute">(tú)</span>}
                  </p>
                  <p className="text-[13px] text-mute">
                    {u.isAdmin ? 'Administrador' : 'Solo ver'} · invitado el {formatDateTime(u.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full border px-2.5 py-0.5 text-xs ${TONE[status.tone]}`}>{status.label}</span>
                  {/* Solo quien aún no entra: su contraseña temporal pudo vencer (duran 7 días). */}
                  {u.enabled && u.status === 'FORCE_CHANGE_PASSWORD' && (
                    <Button
                      type="button"
                      disabled={resend.isPending}
                      onClick={() => {
                        setNotice('')
                        resend.mutate(u.email)
                      }}
                      className="min-h-10 px-4 text-sm"
                    >
                      {resend.isPending && resend.variables === u.email ? '…' : 'Reenviar'}
                    </Button>
                  )}
                  {!isMe && (
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() => toggle.mutate({ username: u.username, enabled: !u.enabled })}
                      className="min-h-10 px-4 text-sm"
                    >
                      {busy ? '…' : u.enabled ? 'Desactivar' : 'Reactivar'}
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </Card>
  )
}
