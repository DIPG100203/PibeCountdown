/** Fases del reloj. "auto" se calcula sola; las demas las podra forzar el admin */
import type {Phase} from '@pibe/shared'
export type { Phase }
export type ResolvedPhase = Exclude<Phase, 'auto'>

export type Parts = {
    months: number
    days: number
    hours: number
    minutes: number
    seconds: number
    /** Milisegundos restantes (0 si ya paso) */
    left: number
}

/** A partir de una hora restante, la fase automatica pasa al final (digitos verdes) */
export const FINAL_WINDOWS_MS = 60 * 60 * 1000

/**
 * Suma meses de calendario respetando el último día del mes.
 * 31 de enero + 1 mes = 28 (o 29) de febrero, no 3 de marzo.
 */
export function addMonths(ts: number, months: number): number {
    const d = new Date(ts)
    const day = d.getDate()
    d.setDate(1) //evita que JS se desborde al mes
    d.setMonth(d.getMonth() + months)
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
    d.setDate(Math.min(day, lastDay))
    return d.getTime()
}

/** Reparte el tiempo restante en meses reales y luego días, horas, minutos y segundos. */
export function getParts(now: number, target: number): Parts {
    if (target <= now) {
        return {months: 0, days: 0, hours: 0, minutes: 0, seconds: 0, left: 0}
    }

    // 1. ¿Cuántos meses completos caben antes del objetivo?
    let months = 0
    while (addMonths(now, months + 1) <= target) months++

    // 2. Lo que sobra, en segundos, se reparte en las demás unidades.
    let rest = Math.floor((target - addMonths(now, months)) / 1000)
    const days = Math.floor(rest / 86_400)
    rest %= 86_400
    const hours = Math.floor(rest / 3_600)
    rest %= 3_600
    const minutes = Math.floor(rest / 60)
    const seconds = rest % 60

    return {months, days, hours, minutes, seconds, left: target - now}
}

/** "auto" depende del tiempo restante; cualquier otra fase es la que forzó el admin. */
export function resolvePhase(phase: Phase, left: number): ResolvedPhase {
    if(phase !== 'auto') return phase
    if(left <= 0) return 'done'
    if(left < FINAL_WINDOWS_MS) return 'final'
    return 'normal'
}

/** 5 → "05". Limita a 0–99 para que nunca se rompa el diseño de dos dígitos. */
export const pad2 = (n: number) => String(Math.min(Math.max(n,0), 99)).padStart(2, '0')