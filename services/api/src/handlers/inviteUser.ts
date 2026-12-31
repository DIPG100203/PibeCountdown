import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda'
import { InviteUserSchema, ResendInviteSchema } from '@pibe/shared'
import { getClaims, isAdmin } from '../lib/auth.ts'
import { json, parseBody } from '../lib/http.ts'
import { inviteUser, resendInvite } from '../lib/usersRepo.ts'

/** Errores conocidos de Cognito, traducidos a algo que el admin entienda. */
const KNOWN_ERRORS: Record<string, [number, string]> = {
  UsernameExistsException: [409, 'Ese correo ya tiene una invitación.'],
  InvalidParameterException: [400, 'Cognito rechazó ese correo. Revísalo.'],
  LimitExceededException: [429, 'Se llegó al límite de correos de invitación por hoy. Intenta mañana.'],
  TooManyRequestsException: [429, 'Demasiadas invitaciones seguidas. Espera un momento.'],
  UserNotFoundException: [404, 'Ese correo no tiene invitación.'],
  UnsupportedUserStateException: [409, 'Esa persona ya activó su cuenta: no hace falta reenviar.'],
}

function cognitoError(err: unknown, fallback: string) {
  const known = err instanceof Error ? KNOWN_ERRORS[err.name] : undefined
  if (known) return json(known[0], { message: known[1] })
  console.error(fallback, err)
  return json(500, { message: fallback })
}

/**
 * POST /users/resend — solo admin. Reenvía la invitación con una contraseña temporal nueva.
 * Vive en la misma Lambda que invitar: así solo una función tiene permiso de AdminCreateUser.
 */
async function resend(event: APIGatewayProxyEventV2WithJWTAuthorizer) {
  const parsed = ResendInviteSchema.safeParse(parseBody(event.body, event.isBase64Encoded))
  if (!parsed.success) return json(400, { message: parsed.error.issues[0]?.message ?? 'Datos inválidos.' })
  try {
    await resendInvite(parsed.data.email)
    return json(200, { email: parsed.data.email })
  } catch (err) {
    return cognitoError(err, 'No se pudo reenviar la invitación.')
  }
}

/** POST /users — solo admin. Invita a alguien por correo. */
export const handler = async (event: APIGatewayProxyEventV2WithJWTAuthorizer) => {
  if (!isAdmin(getClaims(event))) return json(403, { message: 'Solo un administrador puede invitar personas.' })
  if (event.routeKey === 'POST /users/resend') return resend(event)

  const parsed = InviteUserSchema.safeParse(parseBody(event.body, event.isBase64Encoded))
  if (!parsed.success) {
    return json(400, { message: parsed.error.issues[0]?.message ?? 'Datos inválidos.' })
  }

  try {
    return json(201, await inviteUser(parsed.data))
  } catch (err) {
    return cognitoError(err, 'No se pudo enviar la invitación.')
  }
}
