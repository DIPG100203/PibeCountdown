import { describe, expect, it } from 'vitest'
import { parseConfig } from './amplify'

describe('parseConfig', () => {
  it('acepta los dos ids de Cognito', () => {
    expect(parseConfig({ userPoolId: 'us-east-2_abc', userPoolClientId: 'xyz' })).toEqual({
      userPoolId: 'us-east-2_abc',
      userPoolClientId: 'xyz',
    })
  })
  it('sin alguno de los dos, no hay configuración (modo demo)', () => {
    expect(parseConfig({ userPoolId: 'us-east-2_abc' })).toBeNull()
    expect(parseConfig({ userPoolId: '', userPoolClientId: '' })).toBeNull()
    expect(parseConfig('<!doctype html>')).toBeNull()
  })
})
