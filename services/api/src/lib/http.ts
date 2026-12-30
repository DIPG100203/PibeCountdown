import type { APIGatewayProxyResultV2 } from 'aws-lambda'

/** Respuesta JSON con el código de estado indicado. */
export function json(statusCode: number, body: unknown): APIGatewayProxyResultV2 {
  return {
    statusCode,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    body: JSON.stringify(body),
  }
}

/** Lee el cuerpo de la petición como JSON. Devuelve undefined si no es JSON válido. */
export function parseBody(raw: string | undefined, isBase64Encoded = false): unknown {
  if (!raw) return undefined
  try {
    const text = isBase64Encoded ? Buffer.from(raw, 'base64').toString('utf8') : raw
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
