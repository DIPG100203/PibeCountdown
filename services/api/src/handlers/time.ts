import type { TimeResponse } from '@pibe/shared'
import { json } from '../lib/http.ts'

/**
 * GET /time — pública.
 * Devuelve la hora del servidor para que cada navegador corrija su reloj (el "offset").
 */
export const handler = async () => json(200, { now: Date.now() } satisfies TimeResponse)
