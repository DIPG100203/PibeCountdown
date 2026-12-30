import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda'
import { UpdateCountdownSchema } from '@pibe/shared'
import { getClaims, getEmail, isAdmin } from '../lib/auth.ts'
import { saveConfig } from '../lib/configRepo.ts'
import { json, parseBody } from '../lib/http.ts'

/**
 * PUT /countdown — solo el grupo admin.
 * Aquí está la seguridad real: aunque alguien se brinque las guardias del front,
 * sin un token del grupo admin esta función responde 403 y no guarda nada.
 */
export const handler = async (event: APIGatewayProxyEventV2WithJWTAuthorizer) => {
  const claims = getClaims(event)
  if (!isAdmin(claims)) return json(403, { message: 'Solo un administrador puede cambiar la configuración.' })

  // El mismo esquema que valida el formulario del front: las reglas son idénticas en los dos lados.
  const parsed = UpdateCountdownSchema.safeParse(parseBody(event.body, event.isBase64Encoded))
  if (!parsed.success) {
    return json(400, { message: 'Datos inválidos.', issues: parsed.error.issues.map((i) => ({ path: i.path, message: i.message })) })
  }

  try {
    return json(200, await saveConfig(parsed.data, getEmail(claims)))
  } catch (err) {
    console.error('Error al guardar la configuración', err)
    return json(500, { message: 'No se pudo guardar la configuración.' })
  }
}
