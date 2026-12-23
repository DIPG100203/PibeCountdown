import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Reemplazamos el acceso a DynamoDB por una función falsa: estas pruebas no tocan AWS.
vi.mock('../src/lib/configRepo.ts', () => ({
  saveConfig: vi.fn(async (input: object, by: string) => ({ ...input, updateAt: 123, updateBy: by })),
}))

import { handler } from '../src/handlers/putCountdown.ts'
import { saveConfig } from '../src/lib/configRepo.ts'

/** Arma un evento de API Gateway como el que recibe la Lambda. */
function event(groups: string, body: unknown): APIGatewayProxyEventV2WithJWTAuthorizer {
  return {
    body: JSON.stringify(body),
    isBase64Encoded: false,
    requestContext: { authorizer: { jwt: { claims: { 'cognito:groups': groups, email: 'yo@correo.com' }, scopes: [] } } },
  } as unknown as APIGatewayProxyEventV2WithJWTAuthorizer
}

const valid = { title: 'Estreno', target: 1_900_000_000_000, phase: 'auto', message: '' }

beforeEach(() => vi.mocked(saveConfig).mockClear())

describe('PUT /countdown', () => {
  it('rechaza a quien no es admin y no guarda nada', async () => {
    const res = await handler(event('[viewer]', valid))
    expect(res).toMatchObject({ statusCode: 403 })
    expect(saveConfig).not.toHaveBeenCalled()
  })

  it('rechaza datos que no cumplen el esquema', async () => {
    const res = await handler(event('[admin]', { ...valid, title: '' }))
    expect(res).toMatchObject({ statusCode: 400 })
    expect(saveConfig).not.toHaveBeenCalled()
  })

  it('guarda y registra quién hizo el cambio', async () => {
    const res = await handler(event('[admin]', valid))
    expect(res).toMatchObject({ statusCode: 200 })
    expect(saveConfig).toHaveBeenCalledWith(valid, 'yo@correo.com')
  })
})
