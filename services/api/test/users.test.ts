import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Cognito falso: estas pruebas no tocan AWS.
vi.mock('../src/lib/usersRepo.ts', () => ({
  listUsers: vi.fn(async () => []),
  inviteUser: vi.fn(async ({ email }: { email: string }) => ({
    username: 'abc', email, status: 'FORCE_CHANGE_PASSWORD', enabled: true, isAdmin: false, createdAt: 1,
  })),
  setUserEnabled: vi.fn(async () => {}),
  resendInvite: vi.fn(async () => {}),
}))

import { handler as invite } from '../src/handlers/inviteUser.ts'
import { handler as list } from '../src/handlers/listUsers.ts'
import { handler as setEnabled } from '../src/handlers/setUserEnabled.ts'
import { inviteUser, resendInvite, setUserEnabled } from '../src/lib/usersRepo.ts'

function event(groups: string, body?: unknown, username?: string): APIGatewayProxyEventV2WithJWTAuthorizer {
  return {
    body: body === undefined ? undefined : JSON.stringify(body),
    isBase64Encoded: false,
    pathParameters: username ? { username } : undefined,
    requestContext: { authorizer: { jwt: { claims: { 'cognito:groups': groups, sub: 'yo', email: 'yo@correo.com' }, scopes: [] } } },
  } as unknown as APIGatewayProxyEventV2WithJWTAuthorizer
}

beforeEach(() => vi.clearAllMocks())

describe('GET /users', () => {
  it('solo el admin ve la lista', async () => {
    expect(await list(event('[viewer]'))).toMatchObject({ statusCode: 403 })
    expect(await list(event('[admin]'))).toMatchObject({ statusCode: 200 })
  })
})

describe('POST /users', () => {
  it('rechaza a quien no es admin', async () => {
    expect(await invite(event('[viewer]', { email: 'a@b.com', group: 'viewer' }))).toMatchObject({ statusCode: 403 })
    expect(inviteUser).not.toHaveBeenCalled()
  })

  it('rechaza un correo inválido', async () => {
    const res = await invite(event('[admin]', { email: 'no-es-correo', group: 'viewer' }))
    expect(res).toMatchObject({ statusCode: 400 })
    expect(inviteUser).not.toHaveBeenCalled()
  })

  it('normaliza el correo e invita', async () => {
    const res = await invite(event('[admin]', { email: '  Ana@Correo.com ', group: 'viewer' }))
    expect(res).toMatchObject({ statusCode: 201 })
    expect(inviteUser).toHaveBeenCalledWith({ email: 'ana@correo.com', group: 'viewer' })
  })

  it('traduce "ya existe" a 409', async () => {
    vi.mocked(inviteUser).mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'UsernameExistsException' }))
    const res = await invite(event('[admin]', { email: 'a@b.com', group: 'viewer' }))
    expect(res).toMatchObject({ statusCode: 409 })
  })
})

describe('POST /users/resend', () => {
  const resendEvent = (groups: string, body: unknown) => ({ ...event(groups, body), routeKey: 'POST /users/resend' })

  it('solo el admin puede reenviar', async () => {
    expect(await invite(resendEvent('[viewer]', { email: 'a@b.com' }))).toMatchObject({ statusCode: 403 })
    expect(resendInvite).not.toHaveBeenCalled()
  })

  it('reenvía con el correo normalizado y no crea otro usuario', async () => {
    const res = await invite(resendEvent('[admin]', { email: ' Ana@Correo.com ' }))
    expect(res).toMatchObject({ statusCode: 200 })
    expect(resendInvite).toHaveBeenCalledWith('ana@correo.com')
    expect(inviteUser).not.toHaveBeenCalled()
  })

  it('avisa si la persona ya activó su cuenta', async () => {
    vi.mocked(resendInvite).mockRejectedValueOnce(Object.assign(new Error('x'), { name: 'UnsupportedUserStateException' }))
    expect(await invite(resendEvent('[admin]', { email: 'a@b.com' }))).toMatchObject({ statusCode: 409 })
  })
})

describe('PATCH /users/{username}', () => {
  it('no deja que el admin se desactive a sí mismo', async () => {
    const res = await setEnabled(event('[admin]', { enabled: false }, 'yo'))
    expect(res).toMatchObject({ statusCode: 400 })
    expect(setUserEnabled).not.toHaveBeenCalled()
  })

  it('desactiva a otro usuario', async () => {
    const res = await setEnabled(event('[admin]', { enabled: false }, 'otro'))
    expect(res).toMatchObject({ statusCode: 200 })
    expect(setUserEnabled).toHaveBeenCalledWith('otro', false)
  })
})
