import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

/*
 * Piezas de formulario con el estilo del proyecto.
 * Reciben las mismas props que el elemento HTML normal (...props), así que funcionan igual
 * que un <input> o un <button>, pero ya vienen con las clases de Tailwind.
 */

const field = 
    'w-full min-h-12 rounded-xl border border-line bg-bg2 px-3.5 text-base text-ink placeholder:text-mute/60 focus:border-glow focus:outline-none aria-[invalid=true]:border-red-400'

type FieldProps = {label: string; htmlFor: string; error?: string; hint?: string; children: ReactNode}

/** Etiqueta + control + mensaje de error (o una pista si no hay error). */
export function Field({label, htmlFor, error, hint, children}: FieldProps) {
    return(
        <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm text-mute">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-sm text-red-400">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[13px] text-mute">{hint}</p>
      ) : null}
    </div>
    )
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
    return <input {...props} className={`${field} ${props.className ?? ''}`} />
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${field} ${props.className ?? ''}`} />
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${field} py-3 ${props.className ?? ''}`} />
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost'}


export function Button({ variant = 'ghost', className = '', ...props }: ButtonProps) {
  const styles =
    variant === 'primary'
      ? 'border-glow bg-glow font-semibold text-bg hover:brightness-110'
      : 'border-line bg-bg2 text-ink hover:border-mute'
  return (
    <button
      {...props}
      className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border px-5 transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    />
  )
}

/** Tarjeta con título, para cada sección del panel. */
export function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-bg2 p-5 sm:p-7">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl leading-tight font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}