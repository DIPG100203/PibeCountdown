import { UpdateCountdownSchema, type Phase, type UpdateCountdown } from '@pibe/shared'
import { fromLocalInput } from '../../lib/dates'

// Los límites ahora viven en el paquete compartido; se re-exportan para el formulario.
export { MESSAGE_MAX, TITLE_MAX } from '@pibe/shared'

/** Lo que el usuario escribe en el formulario (todo como texto, tal cual viene de los inputs). */
export type ConfigDraft = {
  title: string
  date: string
  phase: Phase
  message: string
}

/** Lo que se guarda. Es el mismo tipo que recibirá la API en el día 9. */
export type ConfigInput = UpdateCountdown

export type ConfigErrors = Partial<Record<'title' | 'date' | 'message', string>>

/**
 * Convierte el borrador al formato que se guarda y lo valida con el esquema compartido.
 * Las reglas (largo del título, fecha válida…) ya no están aquí: están en @pibe/shared,
 * así que la API usará exactamente las mismas.
 */
export function validateConfig(draft: ConfigDraft): { ok: true; value: ConfigInput } | { ok: false; errors: ConfigErrors } {
  const result = UpdateCountdownSchema.safeParse({
    title: draft.title,
    target: fromLocalInput(draft.date), // NaN si la fecha está vacía: zod lo rechaza
    phase: draft.phase,
    message: draft.message,
  })

  if (result.success) return { ok: true, value: result.data }

  // zod devuelve una lista de problemas; la convertimos a un error por campo del formulario.
  const errors: ConfigErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0] === 'target' ? 'date' : issue.path[0] // en el formulario, "target" se llama "date"
    if (field === 'title' || field === 'date' || field === 'message') errors[field] ??= issue.message
  }
  return { ok: false, errors }
}
