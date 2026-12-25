// El timbre de mostrador, sintetizado: no hay archivo de audio que descargar.
let audio: AudioContext | undefined

/** Parciales de una campanita: [Hz, volumen, segundos en apagarse]. No son armónicos, por eso suena a metal. */
const PARCIALES = [
  [2093, 0.2, 1.5],
  [2102, 0.13, 1.2], // casi la misma nota: el batido da el «tiiin» que ondula
  [5776, 0.09, 0.5],
  [11300, 0.04, 0.12], // el golpe
] as const

/** Solo se llama al tocar: el navegador no deja sonar nada antes de un gesto de la persona. */
export function sonarTimbre() {
  const Contexto = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Contexto) return
  audio ??= new Contexto()
  if (audio.state !== 'running') void audio.resume()
  const t = audio.currentTime
  for (const [hz, volumen, dura] of PARCIALES) {
    const tono = audio.createOscillator()
    const sobre = audio.createGain()
    tono.frequency.value = hz
    sobre.gain.setValueAtTime(0.0001, t)
    sobre.gain.exponentialRampToValueAtTime(volumen, t + 0.004)
    sobre.gain.exponentialRampToValueAtTime(0.0001, t + dura)
    tono.connect(sobre).connect(audio.destination)
    tono.start(t)
    tono.stop(t + dura)
  }
}
