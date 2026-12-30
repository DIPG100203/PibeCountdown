import tockUrl from '../../assets/sounds/tock.mp3'
import tickUrl from '../../assets/sounds/tick.mp3'

/**
 * Tic-tac con archivos de audio, alternando: tock, tick, tock, tick…
 *
 * Usamos Web Audio en lugar de new Audio(): los sonidos se decodifican una sola vez
 * y después suenan sin retraso cada segundo.
 * Los navegadores solo dejan sonar audio después de un clic,
 * por eso enableTick() se llama desde el botón de sonido.
 */

// El orden de esta lista es el orden en que suenan.
const SOUNDS = [tockUrl, tickUrl]
const VOLUME = 0.6

let ctx: AudioContext | null = null
let buffers: AudioBuffer[] = []
let index = 0

async function load(url: string, audio: AudioContext): Promise<AudioBuffer> {
    const res = await fetch(url)
    return audio.decodeAudioData(await res.arrayBuffer())
}

export async function enableTick(): Promise<boolean> {
    try {
        ctx ??= new AudioContext()
        await ctx.resume()
        // Se descargan y decodifican solo la primera vez que activas el sonido.
        if (buffers.length === 0) buffers = await Promise.all(SOUNDS.map((url) => load(url, ctx!)))
        index = 0
        return true
    } catch {
        return false
    }
}

export function playTick(): void {
    if (!ctx || buffers.length === 0 || ctx.state !== 'running') return
    const source = ctx.createBufferSource()
    source.buffer = buffers[index]
    index = (index + 1) % buffers.length
    const gain = ctx.createGain()
    gain.gain.value = VOLUME
    source.connect(gain).connect(ctx.destination)
    source.start()
}