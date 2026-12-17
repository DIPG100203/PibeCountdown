const REPO_URL = 'https://github.com/DIPG100203/PibeCountdown'

/** Franja superior que avisa que es el modo demo. */
export function DemoBanner() {
    return (
        <div className="absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-bg/70 px-4 py-2 text-center text-sm backdrop-blur">
            <span className="text-mute">Modo demo · datos de ejemplo</span>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="text-glow underline-offset-4 hover:underline">
                Codigo en GitHub
            </a>
        </div>
    )
}