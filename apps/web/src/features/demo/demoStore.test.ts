import { afterEach, describe, expect, it, vi } from 'vitest'
import { CountdownConfigSchema } from '@pibe/shared'
import { demoStore } from './demoStore'

afterEach(() => demoStore.reset())

describe('demoStore', () => {
  it('empieza con una fecha en el futuro', () => {
    expect(demoStore.get().target).toBeGreaterThan(Date.now())
  })

  it('update cambia solo los campos indicados y crea un objeto nuevo', () => {
    const before = demoStore.get()
    demoStore.update({ title: 'Otro título' })
    const after = demoStore.get()
    expect(after.title).toBe('Otro título')
    expect(after.target).toBe(before.target)
    expect(after).not.toBe(before)
  })

  it('avisa a los suscriptores y deja de avisar al desuscribirse', () => {
    const listener = vi.fn()
    const unsubscribe = demoStore.subscribe(listener)
    demoStore.update({ message: 'hola' })
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
    demoStore.update({ message: 'adiós' })
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('reset regresa a los valores iniciales', () => {
    demoStore.update({ title: 'Cambiado', phase: 'final' })
    demoStore.reset()
    expect(demoStore.get().title).toBe('Dias para Doomsday')
    expect(demoStore.get().phase).toBe('auto')
  })

  it('los datos del demo cumplen el esquema compartido', () => {
    expect(CountdownConfigSchema.safeParse(demoStore.get()).success).toBe(true)
  })
})