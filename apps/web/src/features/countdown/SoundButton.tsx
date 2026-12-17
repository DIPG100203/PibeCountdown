import { enableTick } from "./tick";

type Props = {on: boolean; onChange: (on: boolean) => void}

export function SoundButton({on, onChange}: Props) {
    const toggle = async () => {
        if (on) return onChange(false)
        onChange(await enableTick())
    }

    return (
        <button
         type="button"
         onClick={toggle}
         aria-pressed={on}
         className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border bg-bg2/70 px-4 text-sm backdrop-blur transition-colors ${
         on ? 'border-glow text-glow' : 'border-line text-ink hover:border-mute'
         }`}>
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9v6h4l5 4V5L8 9H4z" />
                {on ? <path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
            </svg>
            {on ? 'Silenciar' : 'Activar tic-tac'}
        </button>
    )
}