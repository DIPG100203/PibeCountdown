import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda'
import type { UsersResponse } from '@pibe/shared'
import { getClaims, isAdmin } from '../lib/auth.ts'
import { json } from '../lib/http.ts'
import { listUsers } from '../lib/usersRepo.ts'

/** GET /users — solo admin. La lista de invitados para el panel. */
export const handler = async (event: APIGatewayProxyEventV2WithJWTAuthorizer) => {
  if (!isAdmin(getClaims(event))) return json(403, { message: 'Solo un administrador puede ver los invitados.' })

  try {
    return json(200, { users: await listUsers() } satisfies UsersResponse)
  } catch (err) {
    console.error('Error al listar usuarios', err)
    return json(500, { message: 'No se pudo cargar la lista de invitados.' })
  }
}
