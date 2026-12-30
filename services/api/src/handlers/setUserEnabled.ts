import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda'
import { SetUserEnabledSchema } from '@pibe/shared'
import { getClaims, isAdmin } from '../lib/auth.ts'
import { json, parseBody } from '../lib/http.ts'
import { setUserEnabled } from '../lib/usersRepo.ts'

/** PATCH /users/{username} — solo admin. Activa o desactiva a un invitado. */
export const handler = async (event: APIGatewayProxyEventV2WithJWTAuthorizer) => {
  const claims = getClaims(event)
  if (!isAdmin(claims)) return json(403, { message: 'Solo un administrador puede cambiar el acceso.' })

  const username = event.pathParameters?.username
  if (!username) return json(400, { message: 'Falta el usuario.' })
  // Evita que el admin se deje fuera a sí mismo por accidente.
  if (username === claims.sub) return json(400, { message: 'No puedes desactivar tu propia cuenta.' })

  const parsed = SetUserEnabledSchema.safeParse(parseBody(event.body, event.isBase64Encoded))
  if (!parsed.success) return json(400, { message: 'Datos inválidos.' })

  try {
    await setUserEnabled(username, parsed.data.enabled)
    return json(200, { username, enabled: parsed.data.enabled })
  } catch (err) {
    if (err instanceof Error && err.name === 'UserNotFoundException') return json(404, { message: 'Ese usuario no existe.' })
    console.error('Error al cambiar el acceso', err)
    return json(500, { message: 'No se pudo cambiar el acceso.' })
  }
}
