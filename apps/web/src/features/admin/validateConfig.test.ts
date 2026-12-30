import { describe, expect, it } from 'vitest'
import { validateConfig, type ConfigDraft } from './validateConfig'

const valid: ConfigDraft = { title: 'Mi cuenta', date: '2026-12-31T23:59:00', phase: 'auto', message: '' }

describe('validateConfig', () => {
  it('acepta un borrador correcto y convierte la fecha a milisegundos', () => {
    const r = validateConfig(valid)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value.target).toBe(new Date(2026, 11, 31, 23, 59).getTime())
  })

  it('quita espacios al inicio y al final', () => {
    const r = validateConfig({ ...valid, title: '  Hola  ', message: ' ya casi ' })
    expect(r.ok && r.value.title).toBe('Hola')
    expect(r.ok && r.value.message).toBe('ya casi')
  })

  it('rechaza título vacío o muy largo', () => {
    expect(validateConfig({ ...valid, title: '   ' })).toEqual({ ok: false, errors: { title: 'Escribe un título' } })
    const long = validateConfig({ ...valid, title: 'x'.repeat(41) })
    expect(long.ok).toBe(false)
  })

  it('rechaza fecha vacía', () => {
    const r = validateConfig({ ...valid, date: '' })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.date).toBeDefined()
  })

  it('junta todos los errores a la vez', () => {
    const r = validateConfig({ title: '', date: '', phase: 'auto', message: 'x'.repeat(141) })
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['date', 'message', 'title'])
  })
})