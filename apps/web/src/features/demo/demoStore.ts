import { useSyncExternalStore } from "react";
import type { Phase } from "../countdown/time";

/** Lo que define a un reloj. En el día 7 este tipo se mudará al paquete compartido con el backend. */
export type CountdownConfig = {
    title: string
    /** Fecha objetivo en milisegundos UTC. */
    target: number
    phase: Phase
    message: string
    /** Cuándo se hizo el último cambio. */
    updateAt: number
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** La fecha del demo siempre es relativa a "ahora", así nunca se acaba. */
function initialConfig(): CountdownConfig {
    const now = Date.now()
    return {
        title: 'Dias para Doomsday',
        target: now + 3 * DAY + 5 * HOUR + 20 * MINUTE,
        phase: 'auto',
        message: '',
        updateAt: now
    }
}


/*
 * Una "tienda" (store) mínima: guarda la configuración en memoria y avisa a quien
 * esté suscrito cada vez que cambia. Así /demo y /demo/admin (día 6) comparten los mismos datos.
 * No llama a ninguna API: vive solo en el navegador y se reinicia al recargar.
 */

let config = initialConfig()
const listeners = new Set<() => void>()

function emit() {
    for (const listener of listeners) listener()
}

export const demoStore = {
    subscribe(listener: () => void) {
        listeners.add(listener)
        return () => listeners.delete(listener)
    },
    get: () => config,
    update(changes: Partial<Omit<CountdownConfig, 'updateAt'>>) {
        config = {...config, ...changes, updateAt: Date.now()}
        emit()
    },
    reset() {
        config = initialConfig()
        emit()
    },
}

export function useDemoConfig(): CountdownConfig {
    return useSyncExternalStore(demoStore.subscribe, demoStore.get)
}