import { useEffect, useState } from "react";

/**
 * Devuelve la hora actual en milisegundos y vuelve a renderizar
 * solo cuando cambia el segundo, no 10 veces por segundo.
 *
 * offset: diferencia con la hora del servidor (la usaremos en el día 9).
 */
export function useNow(offset = 0): number {
    const [now, setNow] = useState(() => Date.now() + offset)

    useEffect(() => {
        let lastSeconds = -1
        // Revisamos cada 100 ms para no "saltarnos" segundos si el navegador se atrasa,
        // pero solo actualizamos el estado cuando el segundo es distinto.
        const id = setInterval(() => {
            const t = Date.now() +  offset
            const second = Math.floor(t / 1000)
            if (second !== lastSeconds) {
                lastSeconds = second
                setNow(t)
            }
        }, 100)
        return () => clearInterval(id)
    }, [offset])
    return now
}