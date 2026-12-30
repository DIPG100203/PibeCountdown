import { describe, expect, it } from 'vitest'
import { cognitoError, friendlyError } from './errors'

describe('friendlyError', () => {
  it('no revela si un correo existe', () => {
    expect(friendlyError(cognitoError('UserNotFoundException'))).toBe(friendlyError(cognitoError('NotAuthorizedException')))
  })
  it('explica los errores del código de recuperación', () => {
    expect(friendlyError(cognitoError('CodeMismatchException'))).toMatch(/código no es correcto/)
    expect(friendlyError(cognitoError('ExpiredCodeException'))).toMatch(/expiró/)
  })
})
