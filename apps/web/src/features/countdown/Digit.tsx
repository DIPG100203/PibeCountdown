import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/**
 * Un dígito que "cae" cuando cambia.
 * El truco es key={value}: cuando el valor cambia, React lo trata como un elemento nuevo,
 * y AnimatePresence anima la salida del viejo y la entrada del nuevo.
 */

export function Digit({value}: {value: string}) {
    const reduce = useReducedMotion()

    return (
        <span className="digit-slot">
            <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                 key ={value}
                 className="absolute inset-0"
                 initial={reduce ? false : {y: '-70%', opacity: 0}}
                 animate={{y: 0, opacity: 1}}
                 exit={reduce ? {opacity: 0} : {y: '45%', opacity: 0}}
                 transition={{duration: 0.38, ease: [0.2, 0.9, 0.3, 1]}}>
                    {value}
                </motion.span>
            </AnimatePresence>
        </span>
    )
}