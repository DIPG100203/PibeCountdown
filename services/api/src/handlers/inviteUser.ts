import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda'
import { InviteUserSchema } from '@pibe/shared'
import { getClaims, isAdmin } from '../lib/auth.ts'
import { json, parseBody } from '../lib/http.ts'
import { inviteUser } from '../lib/usersRepo.ts'

/** Errores conocidos de Cognito, traducidos a algo que el admin entienda. */
const KNOWN_ERRORS: Record<string, [number, string]> = {
  UsernameExistsException: [409, 'Ese correo ya tiene una invitación.'],
  InvalidParameterException: [400, 'Cognito rechazó ese correo. Revísalo.'],
  LimitExceededException: [429, 'Se llegó al límite de correos de invitación por hoy. Intenta mañana.'],
  TooManyRequestsException: [429, 'Demasiadas invitaciones seguidas. Espera un momento.'],
}

/** POST /users — solo admin. Invita a alguien por correo. */
export const handler = async (event: APIGatewayProxyEventV2WithJWTAuthorizer) => {
  if (!isAdmin(getClaims(event))) return json(403, { message: 'Solo un administrador puede invitar personas.' })

  const parsed = InviteUserSchema.safeParse(parseBody(event.body, event.isBase64Encoded))
  if (!parsed.success) {
    return json(400, { message: parsed.error.issues[0]?.message ?? 'Datos inválidos.' })
  }

  try {
    return json(201, await inviteUser(parsed.data))
  } catch (err) {
    const known = err instanceof Error ? KNOWN_ERRORS[err.name] : undefined
    if (known) return json(known[0], { message: known[1] })
    console.error('Error al invitar', err)
    return json(500, { message: 'No se pudo enviar la invitación.' })
  }
}
