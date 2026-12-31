import { getParts, pad2, resolvePhase, type Parts, type Phase } from "./time";
import { useNow } from "./useNow";
import { Digit } from "./Digit";
import { Rings } from "./Rings";
import { Dust } from "./Dust";
import { useEffect, useState, type ReactNode } from "react";
import { SoundButton } from "./SoundButton";
import { playTick } from "./tick";

type Unit = {key: keyof Omit<Parts, 'left'>; label: string}

const UNITS: Unit[] = [
    {key: 'months', label: 'Meses'},
    {key: 'days', label: 'Días'},
    {key: 'hours', label: 'Horas'},
    {key: 'minutes', label: 'Minutos'},
    {key: 'seconds', label: 'Segundos'}
]

type ClockProps = {
    title: string
    /** Fecha objetivo en milisegundos UTC. */
    target: number
    phase?: Phase
    message?: string
    variant?: 'full' | 'preview'
    /** Diferencia con la hora del servidor (ms). La calcula useCountdownData. */
    offset?: number
    children?: ReactNode
}

export function Clock({title, target, phase = 'auto', message = '', variant = 'full', offset = 0, children}: ClockProps) {
    const now = useNow(offset)
    const parts = getParts(now, target)
    const current = resolvePhase(phase, parts.left)
    const step = -Math.ceil(parts.left / 1000)
    const text = current == 'done' ? message || 'Llegó el momento' : message
    const running = parts.left > 0
    const full = variant === 'full'

    const [sound, setSound] = useState(false)
    useEffect(() => {
        if (sound && running) playTick()
    }, [now, sound, running])

    return (
        <section
        data-phase ={current}
        className={`relative stage grid place-items-center overflow-hidden px-4 text-center ${
            full ? 'min-h-svh' : 'aspect-video rounded-2xl border border-line'
        }`}>
            <Dust className="absolute inset-0 size-full" />
            <Rings
              step={step}
              classname="absolute top-[42%] left-1/2 aspect-square w-[min(130cqw,980px)] -translate-x-1/2 -translate-y-1/2 opacity-55"
               />
               <div className="absolute inset-0 bg-linear-to-b from-transparent from-45% to-bg/85"/>
            <div role="timer" aria-label={`${parts.days} dias, ${parts.hours} horas, ${parts.minutes} minutos`} className={`relative z-10 ${full ? 'mt-[22vh]' : 'mt-[12cqw]'}`}>
                <h1 className="mb-1.5 text-[clamp(14px,4cqw,40px)] leading-tight font-semibold tracking-wide">{title}</h1>
                <div className="flex items-start justify-center gap-[clamp(2px,1.4cqw,14px)]">
                    {UNITS.map((unit, i) =>(
                        <div key={unit.key} className="contents">
                            {i > 0 && (
                                <span aria-hidden="true" className="separator text-[clamp(16px,6cqw,64px)] leading-[1.35] text-mute">
                                    :
                                </span>
                            )}
                            <div className="flex flex-col items-center">
                                <div className="digits flex text-[clamp(24px,10cqw,104px)] leading-none font-medium tracking-wider tabular-nums">
                                    {pad2(parts[unit.key])
                                    .split('')
                                    .map((d, j) => (
                                        <Digit key={j} value={d} />
                                    ))}
                                </div>
                                <span className="mt-2 text-[clamp(10px,3.4cqw,13px)] font-semibold text-mute">{unit.label}</span>
                            </div>
                        </div>
                    ))}
                </div>
                <p className="mt-4 min-h-[1.6em] text-[clamp(12px,3cqw,16px)] font-medium text-glow">{text}</p>
            </div>
            {full && (
                <div className="absolute right-[max(16px,3vw)] bottom-[max(16px,3vw)] z-20">
                    <SoundButton on={sound} onChange={setSound} />
                </div>
            )}
            {children}
        </section>
    )
}