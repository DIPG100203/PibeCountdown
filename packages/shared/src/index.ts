import { z } from 'zod'

/*
 * Esquemas compartidos entre el front (apps/web) y el backend (las Lambdas, día 9).
 * Un esquema de zod sirve para dos cosas a la vez:
 *   1. Validar datos en tiempo de ejecución (lo que escribe el usuario, lo que llega a la API).
 *   2. Obtener el tipo de TypeScript con z.infer, sin escribirlo dos veces.
 * Si cambias una regla aquí, cambia en el formulario y en la API al mismo tiempo.
 */

export const TITLE_MAX = 40
export const MESSAGE_MAX = 140

/** Fases del reloj. "auto" se calcula sola; las demás las fuerza el admin. */
export const PhaseSchema = z.enum(['auto', 'normal', 'final', 'done'])
export type Phase = z.infer<typeof PhaseSchema>

export const CountdownConfigSchema = z.object({
    title: z
    .string()
    .trim()
    .min(1, 'Escribe un título')
    .max(TITLE_MAX, `Máximo ${TITLE_MAX} caracteres`),

    /** Fecha objetivo en milisegundos UTC. */
    target: z.number({error: 'Elige una fecha y hora válidas'}).int().positive('Elige una fecha y hora válidas'),
    phase: PhaseSchema,
    message: z.string().trim().max(MESSAGE_MAX, `Máximo ${MESSAGE_MAX} caracteres`),
    /** Cuándo se hizo el último cambio (milisegundos UTC). Lo pone quien guarda. */
    updateAt: z.number().int().nonnegative(),
    /** Quién hizo el último cambio. Lo llenará la API con el correo del admin. */
    updateBy: z.string().optional()    
})

export type CountdownConfig = z.infer<typeof CountdownConfigSchema>

/** Lo que el admin envía al guardar: todo menos los campos que pone el servidor. */
export const UpdateCountdownSchema = CountdownConfigSchema.omit({ updateAt: true, updateBy: true })
export type UpdateCountdown = z.infer<typeof UpdateCountdownSchema>

/** Grupos de Cognito. Se usan para decidir quién entra a /admin. */
export const GROUPS = { admin: 'admin', viewer: 'viewer' } as const
export type Group = (typeof GROUPS)[keyof typeof GROUPS]

/** Respuesta de GET /time: la hora del servidor en milisegundos UTC. */
export const TimeResponseSchema = z.object({ now: z.number().int().positive() })
export type TimeResponse = z.infer<typeof TimeResponseSchema>

// ---------- Invitados (día 9, parte 2) ----------

/** Lo que el admin envía para invitar a alguien. */
export const InviteUserSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Escribe un correo válido')),
  group: z.enum([GROUPS.admin, GROUPS.viewer]),
})
export type InviteUser = z.infer<typeof InviteUserSchema>

/** Reenviar la invitación: solo hace falta el correo. */
export const ResendInviteSchema = InviteUserSchema.pick({ email: true })
export type ResendInvite = z.infer<typeof ResendInviteSchema>

/** Un invitado tal como lo ve el panel. */
export const UserSummarySchema = z.object({
  /** Id interno de Cognito. Es el que se usa en la URL para activar o desactivar. */
  username: z.string(),
  email: z.string(),
  /** Estado de Cognito: FORCE_CHANGE_PASSWORD = aún no entra por primera vez; CONFIRMED = ya entró. */
  status: z.string(),
  enabled: z.boolean(),
  isAdmin: z.boolean(),
  /** Cuándo se creó la invitación (milisegundos UTC). */
  createdAt: z.number().int().nonnegative(),
})
export type UserSummary = z.infer<typeof UserSummarySchema>

export const UsersResponseSchema = z.object({ users: z.array(UserSummarySchema) })
export type UsersResponse = z.infer<typeof UsersResponseSchema>

/** Cuerpo de PATCH /users/{username}. */
export const SetUserEnabledSchema = z.object({ enabled: z.boolean() })
export type SetUserEnabled = z.infer<typeof SetUserEnabledSchema>
