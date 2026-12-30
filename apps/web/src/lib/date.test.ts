import { describe, expect, it } from 'vitest'
import { fromLocalInput, toLocalInput } from './dates'

describe('toLocalInput / fromLocalInput', () => {
  it('ida y vuelta conserva la fecha (al segundo)', () => {
    const ts = new Date(2026, 11, 18, 19, 0, 30).getTime() // 18 dic 2026, 19:00:30 hora local
    expect(toLocalInput(ts)).toBe('2026-12-18T19:00:30')
    expect(fromLocalInput(toLocalInput(ts))).toBe(ts)
  })

  it('rellena con ceros', () => {
    const ts = new Date(2027, 0, 5, 7, 3, 9).getTime()
    expect(toLocalInput(ts)).toBe('2027-01-05T07:03:09')
  })

  it('acepta el formato sin segundos', () => {
    expect(fromLocalInput('2026-12-18T19:00')).toBe(new Date(2026, 11, 18, 19, 0, 0).getTime())
  })

  it('devuelve NaN si está vacío o es inválido', () => {
    expect(fromLocalInput('')).toBeNaN()
    expect(fromLocalInput('no es fecha')).toBeNaN()
  })
})