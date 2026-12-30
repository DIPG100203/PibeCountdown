import { useEffect, useRef } from 'react'

type Particle = { x: number; y: number; r: number; speed: number; alpha: number }

/**
 * Partículas que suben despacio, dibujadas en un <canvas>.
 * Usamos canvas y no cientos de <div> porque así el navegador dibuja todo de una vez,
 * sin que React tenga que comparar elementos en cada cuadro.
 */
export function Dust({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let particles: Particle[] = []
    let frame = 0

    // Ajusta el tamaño real del canvas a la pantalla (y a pantallas de alta densidad).
    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      canvas.width = canvas.clientWidth * dpr
      canvas.height = canvas.clientHeight * dpr
      particles = Array.from({ length: Math.round(canvas.clientWidth / 10) }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: (Math.random() * 1.6 + 0.4) * dpr,
        speed: (Math.random() * 0.25 + 0.05) * dpr,
        alpha: Math.random() * 0.6 + 0.15,
      }))
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#9dffc6'
      for (const p of particles) {
        if (!reduce) {
          p.y -= p.speed
          p.x += Math.sin(p.y / 80) * 0.15 // vaivén suave
          if (p.y < 0) {
            p.y = canvas.height // al salir por arriba, vuelve a entrar por abajo
            p.x = Math.random() * canvas.width
          }
        }
        ctx.globalAlpha = p.alpha
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      if (!reduce) frame = requestAnimationFrame(draw)
    }

    const observer = new ResizeObserver(() => {
      resize()
      if (reduce) draw()
    })
    observer.observe(canvas)
    resize()
    draw()

    // Limpieza: detener la animación y dejar de observar al desmontar.
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />
}