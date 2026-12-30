import { useState } from "react";
import { Link } from "react-router";
import { ConfigForm } from "../features/admin/ConfigForm";
import type { ConfigInput } from "../features/admin/validateConfig";
import { demoStore, useDemoConfig } from "../features/demo/demoStore";
import { DemoBanner } from "../components/DemoBanner";

/** Simula el tiempo que tardaría la API, para que el demo se sienta real. */
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function DemoAdminPage() {
    const config = useDemoConfig()
    const [notice, setNotice] = useState('')

    const save = async (value: ConfigInput) => {
        await wait(400)
        demoStore.update(value)
        setNotice('Guardado. El reloj de /demo ya muestra los cambios.')
    }

    const reset = () => {
        demoStore.reset()
        setNotice('')
    }

    return (
        <div className="min-h-svh bg-bg">
      <DemoBanner floatin={false} />

      <header className="border-b border-line bg-bg2">
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 px-[max(5vw,16px)] py-4">
          <h1 className="text-xl font-semibold">Panel de control</h1>
          <nav className="flex flex-wrap gap-2">
            <Link to="/demo" className="inline-flex min-h-11 items-center rounded-xl border border-line bg-bg px-4 text-sm hover:border-mute">
              Ver reloj
            </Link>
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-line bg-bg px-4 text-sm hover:border-mute"
            >
              Reiniciar demo
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-[max(5vw,16px)] py-[clamp(24px,4vw,48px)]">
        {/* key: cuando la configuración cambia, el formulario se crea de nuevo con los datos nuevos */}
        <ConfigForm key={config.updateAt} config={config} onSave={save} notice={notice} onEdit={() => setNotice('')} />
      </main>
    </div>
    )
}