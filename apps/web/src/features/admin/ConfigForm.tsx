import { useState, type FormEvent } from "react";
import type { Phase } from "../countdown/time";
import type { CountdownConfig } from "../demo/demoStore";
import { Clock } from "../countdown/Clock";
import { Button, Card, Field, Input, Select, Textarea } from "../../components/ui";
import { formatDateTime, fromLocalInput, toLocalInput } from "../../lib/dates";
import { MESSAGE_MAX, TITLE_MAX, validateConfig, type ConfigDraft, type ConfigErrors, type ConfigInput } from "./validateConfig";

const PHASE: {value: Phase; label: string}[] = [
    { value: 'auto', label: 'Automática (cambia sola a la última hora)' },
    { value: 'normal', label: 'Forzar normal' },
    { value: 'final', label: 'Forzar última hora (dígitos verdes)' },
    { value: 'done', label: 'Forzar terminado' },
]

const toDraft = (c: CountdownConfig): ConfigDraft => ({
    title: c.title,
    date: toLocalInput(c.target),
    phase: c.phase,
    message: c.message
})

type Props = {
    config: CountdownConfig
    /** Qué hacer al guardar. En el demo actualiza la store; en el día 9 llamará a la API. */
    onSave: (value: ConfigInput) => Promise<void>
    /** Mensaje de éxito que muestra la página después de guardar. */
    notice?: string
    /** Se llama cuando el usuario empieza a editar (para borrar el mensaje de éxito). */
    onEdit?: () => void
}

/**
 * Formulario de configuración con vista previa en vivo.
 *
 * Guarda un "borrador" (draft) en su propio estado: lo que escribes no afecta al reloj real
 * hasta que le das Guardar. La vista previa sí usa el borrador, para que veas el resultado antes.
 *
 * Importante: quien lo usa le pone key={config.updatedAt}. Cuando la configuración cambia
 * (al guardar o reiniciar), la key cambia y React crea el formulario de nuevo con los datos nuevos.
 */

export function ConfigForm({ config, onSave, notice, onEdit}: Props) {
    const [draft, setDraft] = useState<ConfigDraft>(() => toDraft(config))
    const [errors, setErrors] = useState<ConfigErrors>({})
    const [saving, setSaving] = useState(false)
    const [saveError, setSaveError] = useState('')

    const dirty = JSON.stringify(draft) !== JSON.stringify(toDraft(config))
    const previewTarget = fromLocalInput(draft.date)

    // Actualiza un campo del borrador y limpia su error.
    const set = <K extends keyof ConfigDraft>(key: K, value: ConfigDraft[K]) => {
        setDraft((d) => ({...d, [key]: value}))
        setErrors((e) => ({...e, [key]: undefined}))
        setSaveError('')
        onEdit?.()
    }

    const submit = async (e: FormEvent) => {
        e.preventDefault()
        const result = validateConfig(draft)
        if (!result.ok) {
            setErrors(result.errors)
            return
        }
        setSaving(true)
        try {
            await onSave(result.value)
        } catch (err) {
            setSaveError(err instanceof Error ? err.message: 'No se pudo guardar. Intenta de nuevo.')
            setSaving(false)
        }
    }

    return (
        <Card title="Configuración del reloj" aside={<span className="text-sm text-mute">Último cambio: {formatDateTime(config.updateAt)}</span>}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <form onSubmit={submit} noValidate className="grid content-start gap-5">
          <Field label="Título" htmlFor="cfg-title" error={errors.title}>
            <Input
              id="cfg-title"
              value={draft.title}
              maxLength={TITLE_MAX}
              onChange={(e) => set('title', e.target.value)}
              aria-invalid={Boolean(errors.title)}
            />
          </Field>

          <Field label="Fecha y hora objetivo" htmlFor="cfg-date" error={errors.date} hint="En tu hora local. Cada persona la verá en la suya.">
            <Input
              id="cfg-date"
              type="datetime-local"
              step={1}
              value={draft.date}
              onChange={(e) => set('date', e.target.value)}
              aria-invalid={Boolean(errors.date)}
            />
          </Field>

          <Field label="Fase" htmlFor="cfg-phase">
            <Select id="cfg-phase" value={draft.phase} onChange={(e) => set('phase', e.target.value as Phase)}>
              {PHASE.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Mensaje para todos (opcional)" htmlFor="cfg-message" error={errors.message}>
            <Textarea
              id="cfg-message"
              rows={2}
              maxLength={MESSAGE_MAX}
              value={draft.message}
              onChange={(e) => set('message', e.target.value)}
              aria-invalid={Boolean(errors.message)}
            />
          </Field>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" variant="primary" disabled={!dirty || saving}>
              {saving ? 'Guardando…' : 'Guardar cambios'}
            </Button>
            <Button type="button" disabled={!dirty || saving} onClick={() => setDraft(toDraft(config))}>
              Descartar
            </Button>
            <Button type="button" disabled={saving} onClick={() => set('date', toLocalInput(Date.now() + 59 * 60_000 + 30_000))}>
              Probar última hora
            </Button>
          </div>

          <p role="status" className={`min-h-6 text-sm ${saveError ? 'text-red-400' : 'text-glow'}`}>
            {saveError || notice}
          </p>
        </form>

        <div>
          <p className="mb-2 text-sm text-mute">Vista previa{dirty ? ' (sin guardar)' : ''}</p>
          {/* @container hace que el reloj mida sus tamaños respecto a esta caja, no a la pantalla */}
          <div className="@container">
            <Clock
              variant="preview"
              title={draft.title || 'Sin título'}
              target={Number.isNaN(previewTarget) ? config.target : previewTarget}
              phase={draft.phase}
              message={draft.message}
            />
          </div>
        </div>
      </div>
    </Card>
    )
}

