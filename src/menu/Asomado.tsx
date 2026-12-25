import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { PORTADA } from '@/portada/config'
import { Personaje } from '@/portada/personaje.js'

export type AsomadoHandle = { reaccionar: (especial: boolean) => void }

const DESPIERTO = 2600 // ms que se mueve después de que algo pasa
const DICE = 2400 // ms que dura el globo

/** El personaje asomado sobre la barra del pedido, cuando la portada ya no se ve. */
export function Asomado({ ref, activo }: { ref?: Ref<AsomadoHandle>; activo: boolean }) {
  const caja = useRef<HTMLDivElement>(null)
  const globo = useRef<HTMLParagraphElement>(null)
  const mini = useRef<{ reaccionar: (especial: boolean) => void }>(null)

  useEffect(() => {
    if (!activo) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const svg = caja.current!.querySelector('svg')!
    const yo = new Personaje(svg, PORTADA.personaje, () => mq.matches)
    svg.querySelector('[data-p="sombra"]')?.remove()
    svg.setAttribute('viewBox', yo.t.mango ? '-56 -222 112 112' : `-66 ${-yo.t.alto - 8} 132 104`)
    yo.pose = 'asoma'

    // El reloj corre un rato después de cada toque o scroll; en reposo solo parpadea de vez en cuando.
    let id = 0, hasta = 0, antes = 0, corre = false, yAntes = window.scrollY
    let tSalto = 0, tGlobo = 0
    const cuadro = (t: number) => {
      yo.paso(Math.min(0.034, (t - antes) / 1000 || 0.016))
      antes = t
      corre = t < hasta && !document.hidden
      if (corre) id = requestAnimationFrame(cuadro)
    }
    const despierta = (ms = DESPIERTO) => {
      if (mq.matches) return yo.paso(0.016)
      hasta = Math.max(hasta, performance.now() + ms)
      if (corre || document.hidden) return
      corre = true
      antes = performance.now()
      id = requestAnimationFrame(cuadro)
    }
    const alBajar = () => {
      yo.mirada = [-0.2, window.scrollY > yAntes ? 1 : -0.8]
      yAntes = window.scrollY
      despierta(700)
    }
    const alTocar = (e: PointerEvent) => {
      const c = caja.current!.getBoundingClientRect()
      yo.mirada = [(e.clientX - c.left - 42) / 90, (e.clientY - c.top - 40) / 90]
      despierta(900)
    }
    const parpadea = window.setInterval(() => despierta(1400), 6000)
    window.addEventListener('scroll', alBajar, { passive: true })
    window.addEventListener('pointerdown', alTocar, { passive: true })
    despierta()

    mini.current = {
      reaccionar(especial) {
        yo.hacer(especial || PORTADA.personaje !== 'cuchara' ? 'feliz' : 'resignada', 1.5)
        window.clearTimeout(tSalto)
        tSalto = window.setTimeout(() => yo.saltar(200), 520)
        const g = globo.current!
        g.textContent = especial ? PORTADA.frases.suma : PORTADA.frases.suma2
        g.classList.remove('calla')
        window.clearTimeout(tGlobo)
        tGlobo = window.setTimeout(() => g.classList.add('calla'), DICE)
        despierta()
      },
    }
    return () => {
      mini.current = null
      cancelAnimationFrame(id)
      window.clearInterval(parpadea)
      window.clearTimeout(tSalto)
      window.clearTimeout(tGlobo)
      window.removeEventListener('scroll', alBajar)
      window.removeEventListener('pointerdown', alTocar)
    }
  }, [activo])

  useImperativeHandle(ref, () => ({ reaccionar: (especial) => mini.current?.reaccionar(especial) }), [])

  if (!activo) return null
  return (
    <>
      <div ref={caja} className="asomado" aria-hidden="true"><svg /></div>
      <p ref={globo} className="dice calla" aria-hidden="true" />
    </>
  )
}
