import { describe, expect, it } from 'vitest'
import { userStatus } from './userStatus'

describe('userStatus', () => {
  it('desactivado gana sobre cualquier estado', () => {
    expect(userStatus({ status: 'CONFIRMED', enabled: false }).label).toBe('Desactivado')
  })
  it('quien no ha entrado aún tiene la invitación pendiente', () => {
    expect(userStatus({ status: 'FORCE_CHANGE_PASSWORD', enabled: true }).label).toBe('Invitación pendiente')
  })
  it('quien ya entró está activo', () => {
    expect(userStatus({ status: 'CONFIRMED', enabled: true })).toEqual({ label: 'Activo', tone: 'ok' })
  })
})
