// Los colores y la letra del negocio como variables de CSS: las usan la portada, la carta y el pedido.
import type { CSSProperties } from 'react'
import { COLORES, LETRAS, PORTADA } from './config'
import { fondoPared, mezcla } from './local.js'

const [fondo, hondo, acento, sobreAcento, prenda, prendaFilo] = COLORES[PORTADA.color]
const [letra, peso] = LETRAS[PORTADA.letra]
const tono = (p: number) => mezcla(fondo, '#ffffff', p)

export const FONDO = fondo
export const ESTILO_NEGOCIO = {
  '--fondo': fondo, '--hondo': hondo, '--acento': acento, '--sobre-acento': sobreAcento,
  '--prenda': prenda, '--prenda-filo': prendaFilo, '--cuadro': `${prenda}8c`,
  '--t0': mezcla(fondo, hondo, PORTADA.color === 'noche' ? 1 : 0.85), '--t1': tono(0.1), '--t2': tono(0.22), '--t3': tono(0.42),
  '--letra': `'${letra}'`, '--peso': peso, '--pared': fondoPared(PORTADA.local),
} as CSSProperties
