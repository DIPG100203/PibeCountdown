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
    {key: 'days', label: 'Dias'},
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
    children?: ReactNode
}

export function Clock({title, target, phase = 'auto', message = '', children}: ClockProps) {
    const now = useNow()
    const parts = getParts(now, target)
    const current = resolvePhase(phase, parts.left)
    const step = -Math.ceil(parts.left / 1000)
    const text = current == 'done' ? message || 'Llego el momento' : message
    const running = parts.left > 0

    const [sound, setSound] = useState(false)
    useEffect(() => {
        if (sound && running) playTick()
    }, [now, sound, running])

    return (
        <section
        data-phase ={current}
        className="relative stage grid min-h-svh place-items-center overflow-hidden px-4 text-center">
            <Dust className="absolute inset-0 size-full" />
            <Rings
              step={step}
              classname="absolute top-[42%] left-1/2 aspect-square w-[min(130vw,980px)] -translate-x-1/2 -translate-y-1/2 opacity-55"
               />
               <div className="absolute inset-0 bg-linear-to-b from-transparent from-45% to-bg/85"/>
            <div role="timer" aria-label={`${parts.days} dias, ${parts.hours} horas, ${parts.minutes} minutos`} className="relative z-10 mt-[22vh]">
                <h1 className="mb-1.5 text-[clamp(20px,4vw,40px)] leading-tight font-semibold tracking-wide">{title}</h1>
                <div className="flex items-start justify-center gap-[clamp(4px,1.4vw,14px)]">
                    {UNITS.map((unit, i) =>(
                        <div key={unit.key} className="contents">
                            {i > 0 && (
                                <span aria-hidden="true" className="separator text-[clamp(28px,6vw,64px)] leading-[1.35] text-mute">
                                    :
                                </span>
                            )}
                            <div className="flex flex-col items-center">
                                <div className="digits flex text-[clamp(40px,10vw,104px)] leading-none font-medium tracking-wider tabular-nums">
                                    {pad2(parts[unit.key])
                                    .split('')
                                    .map((d, j) => (
                                        <Digit key={j} value={d} />
                                    ))}
                                </div>
                                <span className="mt-2 text-[13px] font-semibold text-mute">{unit.label}</span>
                            </div>
                        </div>
                    ))}
                </div>
                <p className="mt-4 min-h-[1.6em] font-medium text-glow">{text}</p>
            </div>
            <div className="absolute right-[max(16px,3vw)] bottom-[max(16px,3vw)] z-20">
                <SoundButton on={sound} onChange={setSound} />
            </div>
            {children}
        </section>
    )
}