import { PORTADA } from '@/portada/config'
import { Personaje } from '@/portada/personaje.js'

export type Gesto = 'feliz' | 'resignada' | 'niega'
/** Lo que dice el personaje sobre la barra: así avisa el panel. */
export type Aviso = { texto: string; gesto: Gesto }
export type Dice = (texto: string, gesto?: Gesto) => void
export type Cuchara = { hacer: (gesto: Gesto) => void; parar: () => void }

/** El personaje del menú en el panel: de pie en la entrada o asomado a la barra. El reloj solo corre un rato después de cada gesto. */
export function montarCuchara(svg: SVGSVGElement, donde: 'puerta' | 'barra'): Cuchara {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  const yo = new Personaje(svg, PORTADA.personaje, () => mq.matches)
  const alto = yo.t.mango ? 222 : yo.t.alto + 8
  if (donde === 'barra') {
    svg.querySelector('[data-p="sombra"]')?.remove()
    svg.setAttribute('viewBox', yo.t.mango ? '-56 -222 112 112' : `-66 ${-alto} 132 104`)
    yo.pose = 'asoma'
  } else {
    svg.setAttribute('viewBox', `-88 ${-alto} 176 ${alto + 28}`)
    yo.pose = 'jarra'
  }

  let id = 0, hasta = 0, antes = 0, corre = false, salto = 0
  const cuadro = (t: number) => {
    yo.paso(Math.min(0.034, (t - antes) / 1000 || 0.016))
    antes = t
    corre = t < hasta && !document.hidden
    if (corre) id = requestAnimationFrame(cuadro)
  }
  const despierta = (ms: number) => {
    if (mq.matches) {
      yo.paso(0.016)
      return
    }
    hasta = Math.max(hasta, performance.now() + ms)
    if (corre) return
    corre = true
    antes = performance.now()
    id = requestAnimationFrame(cuadro)
  }
  yo.paso(0.016)
  if (donde === 'puerta') despierta(2600)

  return {
    hacer(gesto) {
      yo.hacer(gesto, 1.6)
      window.clearTimeout(salto)
      if (gesto === 'feliz') salto = window.setTimeout(() => yo.saltar(200), 380)
      despierta(2800)
    },
    parar() {
      cancelAnimationFrame(id)
      window.clearTimeout(salto)
    },
  }
}
