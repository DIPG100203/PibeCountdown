import { Link } from "react-router";

type Props = {
    title: string
    body?: string
    action?: {to: string; label: string}
}

export function FullScreenMessage({title, body, action}: Props) {
    return (
        <main className="stage grid min-h-svh place-items-center px-4 text-center">
            <div className="max-w-md">
                <h1 className="text-[clamp(26px,4vw,40px)] leading-tight font-semibold">{title}</h1>
                {body && <p className="mt-3 text-mute">{body}</p>}
                {action && (
                    <Link to={action.to} className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-glow px-5 font-semibold text-bg">
                        {action.label}
                    </Link>
                )}
            </div>
        </main>
    )
}