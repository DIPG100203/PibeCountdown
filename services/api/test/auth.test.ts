import { describe, expect, it } from 'vitest'
import { getGroups, isAdmin } from '../src/lib/auth.ts'

describe('getGroups', () => {
  it('lee el formato de texto que manda API Gateway', () => {
    expect(getGroups({ 'cognito:groups': '[admin viewer]' })).toEqual(['admin', 'viewer'])
    expect(getGroups({ 'cognito:groups': '[admin]' })).toEqual(['admin'])
  })

  it('acepta un arreglo real', () => {
    expect(getGroups({ 'cognito:groups': ['viewer'] })).toEqual(['viewer'])
  })

  it('sin grupos devuelve una lista vacía', () => {
    expect(getGroups({})).toEqual([])
    expect(getGroups({ 'cognito:groups': '' })).toEqual([])
  })
})

describe('isAdmin', () => {
  it('solo es true para el grupo admin', () => {
    expect(isAdmin({ 'cognito:groups': '[admin]' })).toBe(true)
    expect(isAdmin({ 'cognito:groups': '[viewer]' })).toBe(false)
    expect(isAdmin({})).toBe(false)
  })
})
