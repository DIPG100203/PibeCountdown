import { useState, type FormEvent } from 'react'
import { confirmResetPassword, resetPassword } from 'aws-amplify/auth'
import { Button, Field, Input } from '../components/ui'
import { friendlyError } from './errors'

type Props = {
  /** El correo que ya había escrito en el login, para no pedirlo dos veces. */
  initialEmail: string
  /** Contraseña cambiada: regresa al login con ese correo. */
  onDone: (email: string) => void
  onCancel: () => void
}

/** Errores propios de la recuperación; el resto, igual que en el login. */
function resetError(err: unknown): string {
  const name = err instanceof Error ? err.name : ''
  // Cognito no deja recuperar la contraseña de quien todavía no entra por primera vez.
  if (name === 'NotAuthorizedException') {
    return 'Tu cuenta aún no está activa: entra con la contraseña temporal de tu invitación o pide que te la reenvíen.'
  }
  // La cuenta no tiene un correo verificado a dónde mandar el código.
  if (name === 'InvalidParameterException') return 'No se puede enviar el código a esta cuenta. Pide ayuda al administrador.'
  return friendlyError(err)
}

/**
 * Recuperar contraseña en dos pasos, con Cognito:
 *  1. Escribes tu correo y Cognito te manda un código.
 *  2. Escribes el código y tu nueva contraseña.
 * No necesita sesión: por eso llama a Amplify directo y no pasa por AuthProvider.
 */
export function ForgotPasswordForm({ initialEmail, onDone, onCancel }: Props) {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState(initialEmail)
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const normalized = email.trim().toLowerCase()

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(resetError(err))
    } finally {
      setBusy(false)
    }
  }

  const sendCode = (e: FormEvent) => {
    e.preventDefault()
    if (!normalized) return setError('Escribe tu correo.')
    void run(async () => {
      await resetPassword({ username: normalized })
      setStep('code')
    })
  }

  const savePassword = (e: FormEvent) => {
    e.preventDefault()
    if (!code.trim()) return setError('Escribe el código que te llegó.')
    if (newPassword.length < 8) return setError('Usa al menos 8 caracteres.')
    if (newPassword !== confirm) return setError('Las contraseñas no coinciden.')
    void run(async () => {
      await confirmResetPassword({ username: normalized, confirmationCode: code.trim(), newPassword })
      onDone(normalized)
    })
  }

  const back = (
    <button type="button" onClick={onCancel} className="cursor-pointer text-sm text-mute underline-offset-4 hover:text-ink hover:underline">
      Volver a entrar
    </button>
  )

  if (step === 'email') {
    return (
      <form onSubmit={sendCode} noValidate className="grid gap-5">
        <div>
          <h1 className="text-3xl leading-tight font-semibold">Recuperar contraseña</h1>
          <p className="mt-1 text-mute">Te mandaremos un código a tu correo.</p>
        </div>
        <Field label="Correo" htmlFor="forgot-email">
          <Input id="forgot-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Enviando…' : 'Enviar código'}
        </Button>
        {back}
      </form>
    )
  }

  return (
    <form onSubmit={savePassword} noValidate className="grid gap-5">
      <div>
        <h1 className="text-3xl leading-tight font-semibold">Revisa tu correo</h1>
        {/* Mismo mensaje exista o no la cuenta: así nadie puede averiguar qué correos están invitados. */}
        <p className="mt-1 text-mute">Si {normalized} tiene cuenta, te llegó un código. Puede tardar un minuto o caer en spam.</p>
      </div>
      <Field label="Código" htmlFor="forgot-code">
        <Input
          id="forgot-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
      </Field>
      <Field label="Nueva contraseña" htmlFor="forgot-new" hint="Mínimo 8 caracteres, con mayúscula, minúscula y número.">
        <Input id="forgot-new" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
      </Field>
      <Field label="Confírmala" htmlFor="forgot-confirm">
        <Input id="forgot-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <Button type="submit" variant="primary" disabled={busy}>
        {busy ? 'Guardando…' : 'Cambiar contraseña'}
      </Button>
      <div className="flex flex-wrap justify-between gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(async () => void (await resetPassword({ username: normalized })))}
          className="cursor-pointer text-sm text-mute underline-offset-4 hover:text-ink hover:underline"
        >
          Reenviar código
        </button>
        {back}
      </div>
    </form>
  )
}
