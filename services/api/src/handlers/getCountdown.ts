import { getConfig } from '../lib/configRepo.ts'
import { json } from '../lib/http.ts'

/**
 * GET /countdown — cualquier usuario con sesión (API Gateway ya revisó el token).
 * Devuelve la configuración actual del reloj.
 */
export const handler = async () => {
  try {
    return json(200, await getConfig())
  } catch (err) {
    console.error('Error al leer la configuración', err)
    return json(500, { message: 'No se pudo leer la configuración.' })
  }
}
