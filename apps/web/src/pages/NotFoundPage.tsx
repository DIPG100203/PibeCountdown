import { FullScreenMessage } from "../components/FullScreenMessage";

export function NotFoundPage() {
    return(
        <FullScreenMessage
         title="Esta página no existe"
         body="Revisa el enlace o vuelve al inicio."
         action={{to: '/', label: 'Ir al inicio'}}
        />
    )
}