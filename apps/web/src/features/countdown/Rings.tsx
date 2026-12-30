import { memo } from "react";

type RingSpec = {
    r: number
    count: number
    length: number
    width: number
    opacity: number
    degPerStep: number
}

const RINGS: RingSpec[] = [
    {r: 470, count: 60, length: 22, width: 2, opacity: 0.7, degPerStep: 6},
    {r: 380, count: 120, length: 10, width: 1.2, opacity: 0.5, degPerStep: -3},
    {r: 290, count: 24, length: 30, width: 3, opacity: 0.35, degPerStep: 15}
]

/**
 * Las marcas de un anillo. memo() evita volver a calcular cientos de líneas cada segundo:
 * como sus props nunca cambian, React reutiliza el resultado anterior.
 */
const RingTicks = memo(function RingTicks({spec}: {spec: RingSpec}) {
    const {r, count, length, width, opacity} = spec
    return (
        <>
          {Array.from({length: count}, (_, i) => {
            const angle = (i / count) * Math.PI *2
            const big = i % 5 === 0
            const len = big ? length * 1.8 : length
            return (
                <line
                  key={i}
                  x1={500 + Math.cos(angle) * r}
                  y1={500 + Math.sin(angle) * r}
                  x2={500 + Math.cos(angle) * (r - len)}
                  y2={500 + Math.sin(angle) * (r - len)}
                  stroke="#5cf0a0"
                  strokeOpacity={big ? opacity : opacity * 0.5}
                  strokeWidth={big ? width * 1.6 : width} />
            )
          })}
          <circle cx={500} cy={500} r={r+8} fill="none" stroke="#5cf0a0" strokeOpacity={opacity * 0.35} />
        </>
    )
})
/**
 * Anillos tipo reloj que avanzan un paso por cada segundo.
 *
 * El ángulo se mantiene entre 0° y 360°: con millones de grados el navegador pierde
 * precisión y los anillos "brincan". Al completar una vuelta, la key del grupo cambia,
 * React lo vuelve a crear y así la transición no gira 354° hacia atrás.
 */
export function Rings({step, classname = ''}: {step: number; classname?: string}) {
    return (
        <svg viewBox="0 0 1000 1000" aria-hidden="true" className={`rings ${classname}`}>
            {RINGS.map((spec) => {
                const total = step * spec.degPerStep
                const turn = Math.floor(total / 360)
                const angle = total - turn * 360
                return (
                    <g key={`${spec.r}-${turn}`} style={{transform: `rotate(${angle}deg)`}}>
                        <RingTicks spec={spec} />
                    </g>
                )
            })}
        </svg>
    )
}