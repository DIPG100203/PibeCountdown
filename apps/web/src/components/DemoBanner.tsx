import { Link } from "react-router"

const REPO_URL = 'https://github.com/DIPG100203/PibeCountdown'

type Props = {
    /** true: flota encima del reloj. false: franja normal arriba de la página. */
    floatin?: boolean
    /** Enlace opcional a otra página del demo. */
    link?: {to: string; label: string}
}

/** Franja superior que avisa que es el modo demo. */
export function DemoBanner({ floatin = true, link}: Props) {
    return (
        <div className={`z-20 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2 text-center text-sm ${
                floatin ? 'absolute inset-x-0 top-0 bg-bg/70 backdrop-blur' : 'border-b border-line bg-bg2'
            }`}>
            <span className="text-mute">Modo demo · tus cambios solo se ven en tu navegador</span>
            {link && (
                <Link to={link.to} className="text-glow underline-offset-4 hover:underline">
                    {link.label}
                </Link>
            )}
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="text-glow underline-offset-4 hover:underline">
                Código en GitHub
            </a>
        </div>
    )
}