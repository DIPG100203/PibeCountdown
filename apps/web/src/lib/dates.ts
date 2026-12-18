const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Milisegundos UTC → texto para <input type="datetime-local">, en la hora local del navegador.
 * Ejemplo: 1797642000000 → "2026-12-18T19:00:00" (en CDMX).
 */
export function toLocalInput(ts: number): string {
    const d = new Date(ts)
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** Texto de <input type="datetime-local"> (hora local) → milisegundos UTC. NaN si está vacío o es inválido. */
export function fromLocalInput(value: string): number {
    return value ? new Date(value).getTime() : NaN
}

/** Fecha legible en español, p. ej. "18 dic 2026, 19:00". */
export function formatDateTime(ts: number): string {
    return new Intl.DateTimeFormat('es-MX', {dateStyle: 'medium', timeStyle: 'short'}).format(ts)
}