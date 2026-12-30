import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda'
import type { Group } from '@pibe/shared'

type Claims = Record<string, string | number | boolean | string[]>

/** Los datos del token de Cognito que API Gateway ya validó (firma, expiración y cliente). */
export function getClaims(event: APIGatewayProxyEventV2WithJWTAuthorizer): Claims {
  return (event.requestContext.authorizer?.jwt?.claims ?? {}) as Claims
}

/**
 * Grupos de Cognito del usuario.
 * API Gateway entrega las listas del token como texto, por ejemplo "[admin viewer]",
 * así que aceptamos tanto un arreglo real como ese formato.
 */
export function getGroups(claims: Claims): Group[] {
  const raw = claims['cognito:groups']
  if (Array.isArray(raw)) return raw as Group[]
  if (typeof raw !== 'string' || raw.trim() === '') return []
  return raw
    .replace(/^\[|\]$/g, '')
    .split(/[\s,]+/)
    .filter(Boolean) as Group[]
}

export function isAdmin(claims: Claims): boolean {
  return getGroups(claims).includes('admin')
}

export function getEmail(claims: Claims): string {
  return typeof claims.email === 'string' ? claims.email : 'desconocido'
}
