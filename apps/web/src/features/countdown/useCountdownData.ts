import { useQuery } from '@tanstack/react-query'
import { api } from '../../api/client'

/** Cada cuánto el reloj pregunta si el admin cambió algo. */
export const POLL_MS = 30_000

/**
 * Los datos del reloj privado: la configuración (se vuelve a pedir cada 30 s) y la
 * diferencia con la hora del servidor. Las páginas no saben de fetch ni de tokens: solo usan este hook.
 * Si algún día pasas a WebSocket, solo cambia este archivo.
 */
export function useCountdownData() {
  const config = useQuery({
    queryKey: ['countdown'],
    queryFn: api.getCountdown,
    refetchInterval: POLL_MS,
  })

  // Hora del servidor: corrige relojes mal puestos. Se pide al cargar y cada 10 minutos.
  const offset = useQuery({
    queryKey: ['server-time'],
    staleTime: 10 * 60_000,
    refetchInterval: 10 * 60_000,
    queryFn: async () => {
      const sent = Date.now()
      const { now } = await api.getTime()
      const received = Date.now()
      // La respuesta tardó (received - sent) en ir y volver: compensamos la mitad del viaje.
      return now + (received - sent) / 2 - received
    },
  })

  return {
    config: config.data,
    offset: offset.data ?? 0,
    isLoading: config.isLoading,
    error: config.error,
    /** Falló la última consulta, pero seguimos mostrando la anterior. */
    stale: Boolean(config.error && config.data),
  }
}
