import { describe, expect, it } from 'vitest'
import { addMonths, getParts, pad2, resolvePhase, FINAL_WINDOWS_MS } from './time'

// Atajo para escribir fechas legibles en las pruebas
const ts = (iso: string) => new Date(iso).getTime()

describe('addMonths', () => {
  it('respeta el último día del mes', () => {
    const r = new Date(addMonths(ts('2026-01-31T12:00:00'), 1))
    expect(r.getMonth()).toBe(1) // febrero (los meses empiezan en 0)
    expect(r.getDate()).toBe(28)
  })

  it('cruza de año', () => {
    const r = new Date(addMonths(ts('2026-11-15T00:00:00'), 3))
    expect(r.getFullYear()).toBe(2027)
    expect(r.getMonth()).toBe(1)
    expect(r.getDate()).toBe(15)
  })
})

describe('getParts', () => {
  it('devuelve ceros si la fecha ya pasó', () => {
    const p = getParts(ts('2026-12-20T00:00:00'), ts('2026-12-18T00:00:00'))
    expect(p).toEqual({ months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, left: 0 })
  })

  it('separa días, horas, minutos y segundos', () => {
    const now = ts('2026-12-15T10:00:00')
    const target = now + ((3 * 24 + 5) * 3600 + 20 * 60 + 12) * 1000
    const p = getParts(now, target)
    expect([p.months, p.days, p.hours, p.minutes, p.seconds]).toEqual([0, 3, 5, 20, 12])
  })

  it('cuenta meses de calendario', () => {
    const p = getParts(ts('2026-01-13T09:00:00'), ts('2026-12-18T09:00:00'))
    expect(p.months).toBe(11)
    expect(p.days).toBe(5)
  })
})

describe('resolvePhase', () => {
  it('en auto cambia según el tiempo restante', () => {
    expect(resolvePhase('auto', FINAL_WINDOWS_MS + 1)).toBe('normal')
    expect(resolvePhase('auto', FINAL_WINDOWS_MS - 1)).toBe('final')
    expect(resolvePhase('auto', 0)).toBe('done')
  })

  it('respeta la fase forzada por el admin', () => {
    expect(resolvePhase('final', 10 * FINAL_WINDOWS_MS)).toBe('final')
  })
})

describe('pad2', () => {
  it('rellena con cero y limita a dos dígitos', () => {
    expect(pad2(3)).toBe('03')
    expect(pad2(120)).toBe('99')
    expect(pad2(-4)).toBe('00')
  })
})