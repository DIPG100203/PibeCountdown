import type { Phase } from "../countdown/time";
import type { CountdownConfig } from "../demo/demoStore";
import { fromLocalInput } from "../../lib/dates";

/** Lo que el usuario escribe en el formulario (todo como texto, tal cual viene de los inputs). */
export type ConfigDraft = {
    title: string
    date: string
    phase: Phase
    message: string
}

/** Lo que se guarda: igual que la configuración, sin updatedAt (eso lo pone quien guarda). */
export type ConfigInput = Omit<CountdownConfig, 'updateAt'>

export type ConfigErrors = Partial<Record<'title' | 'date' | 'message', string>>

export const TITLE_MAX = 40
export const MESSAGE_MAX = 140

/**
 * Revisa el borrador y, si está bien, lo convierte a lo que se guarda.
 * Es una función pura: no toca React ni el DOM, así que se prueba fácil.
 * En el día 7 la cambiaremos por un esquema de zod compartido con el backend.
 */
export function validateConfig(draft: ConfigDraft): {ok: true; value: ConfigInput} | {ok: false; errors: ConfigErrors} {
    const errors: ConfigErrors = {}
    const title = draft.title.trim()
    const message = draft.message.trim()
    const target = fromLocalInput(draft.date)

    if(!title) errors.title = 'Escribe un título'
    else if (title.length > TITLE_MAX) errors.title = `Maximo ${TITLE_MAX} caracteres`

    if(Number.isNaN(target)) errors.date = 'Elige una fecha y horas validas'

    if(message.length > MESSAGE_MAX) errors.message = `Maximo ${MESSAGE_MAX} caracteres`

    if(Object.keys(errors).length > 0) return {ok: false, errors}
    return {ok: true, value: {title, target, phase: draft.phase, message}}
}