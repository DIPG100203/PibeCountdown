import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/authContext'
import { authEnabled } from '../lib/amplify'
import { Button, Field, Input } from '../components/ui'
import { FullScreenMessage } from '../components/FullScreenMessage'
import { ForgotPasswordForm } from '../auth/ForgotPasswordForm'
import { friendlyError } from '../auth/errors'
import { Rings } from '../features/countdown/Rings'

export function LoginPage() {
  const { user, signInWithPassword, completeNewPassword } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Si RequireAuth te mandó aquí, regresas a donde querías ir; si no, al reloj.
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [step, setStep] = useState<'credentials' | 'new-password' | 'forgot'>('credentials')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  // Sin Cognito configurado (hasta el día 8), mostramos un aviso en lugar del formulario.
  if (!authEnabled) {
    return (
      <FullScreenMessage
        title="El inicio de sesión aún no está configurado"
        body="Faltan los datos de Cognito en apps/web/.env.local. Mientras tanto, puedes ver el demo."
        action={{ to: '/demo', label: 'Ver el demo' }}
      />
    )
  }

  // Si ya hay sesión, no tiene sentido mostrar el login.
  if (user) return <Navigate to={from} replace />

  const onCredentials = async (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Escribe tu correo y tu contraseña.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const result = await signInWithPassword(email.trim().toLowerCase(), password)
      if (result === 'new-password-required') setStep('new-password')
      else navigate(from, { replace: true })
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  const onNewPassword = async (e: FormEvent) => {
    e.preventDefault()
    if (newPassword.length < 8) return setError('Usa al menos 8 caracteres.')
    if (newPassword !== confirm) return setError('Las contraseñas no coinciden.')
    setBusy(true)
    setError('')
    try {
      await completeNewPassword(newPassword)
      navigate(from, { replace: true })
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="stage relative grid min-h-svh place-items-center overflow-hidden px-4 py-10">
      <Rings
        step={0}
        classname="absolute top-1/2 left-1/2 aspect-square w-[min(140vw,900px)] -translate-x-1/2 -translate-y-1/2 opacity-30"
      />

      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-line bg-bg2/85 p-7 backdrop-blur">
        {step === 'credentials' ? (
          <form onSubmit={onCredentials} noValidate className="grid gap-5">
            <div>
              <h1 className="text-3xl leading-tight font-semibold">Entrar</h1>
              <p className="mt-1 text-mute">Solo para invitados.</p>
            </div>
            <Field label="Correo" htmlFor="login-email">
              <Input id="login-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field label="Contraseña" htmlFor="login-password">
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            {notice && !error && <p className="text-sm text-glow">{notice}</p>}
            {error && <p className="text-sm text-red-400">{error}</p>}
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? 'Entrando…' : 'Entrar'}
            </Button>
            <button
              type="button"
              onClick={() => {
                setError('')
                setNotice('')
                setStep('forgot')
              }}
              className="cursor-pointer justify-self-center text-sm text-mute underline-offset-4 hover:text-ink hover:underline"
            >
              ¿Olvidaste tu contraseña?
            </button>
          </form>
        ) : step === 'forgot' ? (
          <ForgotPasswordForm
            initialEmail={email}
            onDone={(changedEmail) => {
              setEmail(changedEmail)
              setPassword('')
              setNotice('Listo, tu contraseña cambió. Entra con la nueva.')
              setStep('credentials')
            }}
            onCancel={() => setStep('credentials')}
          />
        ) : (
          <form onSubmit={onNewPassword} noValidate className="grid gap-5">
            <div>
              <h1 className="text-3xl leading-tight font-semibold">Crea tu contraseña</h1>
              <p className="mt-1 text-mute">Es tu primer inicio de sesión: cambia la contraseña temporal que te llegó por correo.</p>
            </div>
            <Field label="Nueva contraseña" htmlFor="login-new" hint="Mínimo 8 caracteres, con mayúscula, minúscula y número.">
              <Input id="login-new" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </Field>
            <Field label="Confírmala" htmlFor="login-confirm">
              <Input id="login-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </Field>
            {error && <p className="text-sm text-red-400">{error}</p>}
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? 'Guardando…' : 'Guardar y entrar'}
            </Button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-mute">
          ¿Solo quieres verlo?{' '}
          <Link to="/demo" className="text-glow underline-offset-4 hover:underline">
            Ver el demo
          </Link>
        </p>
      </div>
    </main>
  )
}