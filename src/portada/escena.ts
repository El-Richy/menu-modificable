// El movimiento de la portada: el personaje sostiene el plato, lo lanza para traer otro, sigue el dedo
// con los ojos, y el local de atrás reacciona. React pone el marcado y la ficha; esto mueve la escena.
import { Local } from './local.js'
import { n2, Personaje } from './personaje.js'
import { PORTADA } from './config'
import type { PlatoPortada } from './hoy'
import { sonarTimbre } from './timbre'

const { abs, cos, max, min, PI, sin } = Math
const RADIO = 72 // del plato, en unidades del dibujo
const SUELO = 14
const VUELO = 0.82 // segundos en el aire
const REPOSO = 9000 // ms sin que pase nada hasta que el personaje se queda quieto
const GUINO = 10000 // ms entre los ratos en que se mueve solo
const GUINO_DURA = 1400

export type Escena = ReturnType<typeof montarEscena>

export function montarEscena(portada: HTMLElement, alCambiar: (i: number, dir: number) => void, alVer: (seVe: boolean) => void) {
  const $ = <T extends Element>(s: string) => portada.querySelector(s) as unknown as T
  const escena = $<HTMLElement>('.escena')
  const lanzado = $<HTMLElement>('.lanzado')
  const cara = $<HTMLElement>('.cara')
  const toca = $<HTMLElement>('.toca')
  const globo = $<HTMLElement>('.globo')
  const campana = $<SVGSVGElement>('.campana')
  const timbre = $<HTMLElement>('.timbre')
  const titulo = $<HTMLElement>('h1')

  const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
  const quieto = () => mq.matches
  const actor = new Personaje($<SVGSVGElement>('.actor'), PORTADA.personaje, quieto)
  actor.trae = true
  actor.pose = 'muestra'
  const local = new Local($<HTMLElement>('.local'))
  local.poner(PORTADA.local)

  const fin = new AbortController()
  const oye = { signal: fin.signal }
  const pasivo = { signal: fin.signal, passive: true }
  const M = { w: 0, h: 0, k: 1, x: 0 }
  const vuelo = { t: -1, dir: 1, cambio: false, cola: 0, x0: 0, y0: 0, frase: '' }
  let platos: PlatoPortada[] = []
  let i = 0
  let arr = 0, arrV = 0, inc = 0, incV = 0 // arrastre con el dedo e inclinación del plato
  let agarrado = false
  let vista = true, corre = false, antes = 0, cuadroId = 0, miro = 0, agito = 0, hasta = 0
  let y = window.scrollY, yAntes = y, parallax = true
  let pasoToca = 0
  let tGlobo = 0, tCola = 0

  function ponerImagen() {
    const p = platos[i]
    lanzado.hidden = !p
    if (!p) return
    // La misma clase que la carta: el salto al pedido copia la inicial de aquí.
    const inicial = Object.assign(document.createElement('span'), { className: 'dish-media-empty', textContent: p.nombre.slice(0, 1) })
    let nodo: HTMLElement = inicial
    if (p.src) {
      nodo = Object.assign(document.createElement('img'), { src: p.src, alt: '', draggable: false, onerror: () => nodo.replaceWith(inicial) })
      if (p.dibujo) nodo.dataset.libre = ''
    }
    cara.replaceChildren(nodo)
    lanzado.classList.toggle('servido', !p.dibujo)
  }

  function medir() {
    M.w = escena.clientWidth
    M.h = escena.clientHeight
    if (!M.w || !M.h) return
    const t = actor.t
    const izq = t.mango ? 50 : 74
    const mx = t.mango ? 50 : t.hombro[0] + 36
    const der = mx + 58 + RADIO
    M.k = max(0.5, min((M.h - SUELO) / 252, (M.w - 16) / (izq + der), 2.1))
    M.x = (M.w - (der + izq) * M.k) / 2 + izq * M.k
    actor.svg.setAttribute('viewBox', '0 -240 10 240')
    actor.svg.style.cssText = `width:${10 * M.k}px;height:${240 * M.k}px;left:${M.x}px;bottom:${SUELO}px`
    const ancho = (t.mango ? 100 : 130) * M.k
    toca.style.cssText = `width:${ancho}px;height:${t.alto * M.k}px;left:${M.x - ancho / 2}px;bottom:${SUELO}px`
    lanzado.style.width = lanzado.style.height = `${2 * RADIO * M.k}px`
    lanzado.style.setProperty('--r', `${RADIO * M.k}px`)
    const gx = M.x + (t.mango ? 46 : 34) * M.k
    globo.style.left = `${gx}px`
    globo.style.bottom = `${SUELO + (t.mango ? 190 : max(t.alto + 8, 174)) * M.k}px`
    globo.style.maxWidth = `${M.w - gx - 14}px`

    const grande = window.innerWidth >= 900
    const izqE = grande ? escena.offsetLeft : 0
    const suelo = portada.clientHeight - escena.offsetTop - escena.offsetHeight + SUELO
    const px = M.x + (mx + 58) * M.k
    const kl = min(1.35, M.k)
    local.medir({
      w: portada.clientWidth, h: portada.clientHeight, suelo,
      x0: grande ? izqE - 20 : 0, riel: grande ? 74 : escena.offsetTop + 10,
      k: kl * (grande ? 0.92 : 0.8), kl: grande ? 1.5 : 0.92,
      lx: grande ? izqE + px : M.w - 42, luzX: izqE + px, luzY: suelo + 116 * M.k,
      luz: grande || lamparaLibre(), ly: grande ? 100 : max(70, escena.offsetTop - 34),
    })
    portada.style.setProperty('--suelo', `${suelo}px`)

    const toque = max(48, min(72, 56 * M.k)) // para el dedo: nunca menos de 48 px
    // En el teléfono las flechas están a la misma altura: el timbre se corre para no quedar debajo.
    const cx = min(px, M.w - 29 * M.k, grande ? Infinity : M.w - 100 - toque / 2)
    campana.style.cssText = `width:${46 * M.k}px;left:${cx - 23 * M.k}px;bottom:${SUELO - 3 * M.k}px`
    timbre.style.cssText = `width:${toque}px;height:${toque}px;left:${cx - toque / 2}px;bottom:${max(0, SUELO - 8 * M.k)}px`
    ponerPlato()
    despierta()
  }

  /** Si el nombre del negocio llega hasta la lámpara, la lámpara no sale. */
  function lamparaLibre() {
    const r = document.createRange()
    r.selectNodeContents(titulo)
    return ![...(r.getClientRects?.() ?? [])].some((c) => c.right > window.innerWidth - 82)
  }

  function ponerPlato() {
    let [x, yy] = actor.mano(1)
    const p = vuelo.t < 0 ? 0 : min(1, max(0, (vuelo.t - 0.14) / VUELO))
    if (p > 0) [x, yy] = [vuelo.x0, vuelo.y0]
    const e = p * p * (3 - 2 * p)
    const c = cos(2 * PI * e) // el plato da la vuelta en el aire
    const alto = 4 * 78 * p * (1 - p)
    const r = RADIO * M.k
    const cx = (x + 58 + arr / M.k) * M.k + M.x
    const cy = (yy - (actor.t.mango ? 32 : 44) - alto) * M.k - SUELO
    lanzado.classList.toggle('volteado', c < 0)
    const plano = p > 0 && p < 1 ? max(abs(c), 0.04) : 1
    lanzado.style.transform = `translate3d(${n2(cx - r)}px,${n2(cy + r)}px,0) rotate(${n2(inc + vuelo.dir * 26 * sin(PI * p))}deg) scaleY(${n2(plano)})`
  }

  function tocarCampana() {
    if (quieto() || !campana.animate) return
    campana.querySelector('.badajo')?.animate([{ transform: 'none' }, { transform: 'translateY(4px)' }, { transform: 'none' }], { duration: 170 })
    campana.animate([0, -9, 8, -6, 4, 0].map((g) => ({ transform: `rotate(${g}deg)` })), { duration: 520, easing: 'ease-out' })
    campana.querySelectorAll('.ondas path').forEach((o) => o.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], { duration: 620 }))
  }

  function decir(texto: string) {
    globo.classList.add('calla')
    clearTimeout(tGlobo)
    tGlobo = window.setTimeout(() => {
      globo.textContent = texto
      globo.classList.remove('calla')
    }, quieto() ? 0 : 130)
  }

  function ir(dir: number) {
    const n = platos.length
    if (n < 2) return
    if (vuelo.t >= 0) {
      vuelo.cola = dir
      return
    }
    i = (i + dir + n) % n
    alCambiar(i, dir)
    vuelo.dir = dir
    const { frases } = PORTADA
    const frase = i ? frases.otro[(i - 1) % frases.otro.length] : frases.vuelve
    if (quieto()) {
      ponerImagen()
      decir(frase)
      despierta()
      return
    }
    globo.classList.add('calla')
    const sig = platos[i].src
    if (sig) new Image().src = sig
    local.soplo(dir * 34)
    Object.assign(vuelo, { t: 0, cambio: false, frase })
    actor.gesto = null
    actor.hacer('lanza', 0.34)
    ;[vuelo.x0, vuelo.y0] = actor.mano(1)
    despierta()
  }

  function pasoVuelo(dt: number) {
    if (vuelo.t >= 0) {
      vuelo.t += dt
      const p = (vuelo.t - 0.14) / VUELO
      if (p > 0.5 && !vuelo.cambio) {
        vuelo.cambio = true
        ponerImagen()
      }
      if (vuelo.t > 0.34 && p < 0.86 && !actor.gesto) actor.hacer('espera', VUELO * 0.9 - vuelo.t + 0.14)
      if (p >= 1) {
        // Aterriza: el personaje lo recibe con peso y suena (sin sonido) la campanita.
        vuelo.t = -1
        actor.gesto = null
        actor.empujar(26, -4.5)
        tocarCampana()
        incV += vuelo.dir * 190
        if (i === 0) actor.hacer('feliz', 0.8)
        decir(vuelo.frase)
        const c = vuelo.cola
        vuelo.cola = 0
        if (c) tCola = window.setTimeout(() => ir(c), 90)
      }
    }
    incV += (-inc * 190 - incV * 9) * dt
    inc += incV * dt
    if (!agarrado) {
      arrV += (-arr * 240 - arrV * 20) * dt
      arr += arrV * dt
    }
  }

  // Un solo reloj, y solo mientras la portada se ve.
  function cuadro(t: number) {
    // Mientras solo respira, basta con la mitad de los cuadros; con el dedo, el scroll o un gesto, todos.
    const calma = vuelo.t < 0 && !agarrado && !actor.gesto && t - miro > 1200 && t - agito > 1200 && window.scrollY === y
    if (calma && t - antes < 30) {
      cuadroId = requestAnimationFrame(cuadro)
      return
    }
    const dt = min(0.034, (t - antes) / 1000 || 0.016)
    antes = t
    if (t - miro > 2600) {
      actor.golpea = PORTADA.personaje === 'cuchara' && sin(t / 1900) > 0.35 // zapatea de impaciencia
      actor.mirada = sin(t / 1300) > 0.2 ? null : [1, 0.15]
    }
    const d = window.scrollY - y
    y += abs(d) < 0.4 ? d : d * min(1, dt * 14)
    if (d || parallax) local.baja(max(0, min(portada.clientHeight, y))) // el fondo se queda un poco atrás
    parallax = d !== 0
    pasoVuelo(dt)
    actor.paso(dt)
    ponerPlato()
    local.paso(dt)
    // Sin parar gastaba medio núcleo: tras un rato sin que pase nada se queda quieto, y cada tanto se mueve solo.
    const ocupado = vuelo.t >= 0 || agarrado || actor.gesto !== null || d !== 0 || t < hasta || t - max(miro, agito) < REPOSO
    corre = vista && !document.hidden && !quieto() && ocupado
    if (corre) cuadroId = requestAnimationFrame(cuadro)
  }

  function despierta() {
    agito = performance.now()
    if (document.hidden) return
    if (quieto()) {
      actor.mirada = null
      actor.paso(0.016)
      local.baja(0)
      ponerPlato()
      return
    }
    arranca()
  }

  function arranca() {
    if (corre || !vista || document.hidden || quieto()) return
    corre = true
    antes = performance.now()
    cuadroId = requestAnimationFrame(cuadro)
  }
  const guino = window.setInterval(() => {
    hasta = performance.now() + GUINO_DURA
    arranca()
  }, GUINO)

  // Deslizar el dedo sobre la escena cambia de plato.
  {
    let x0 = 0, y0 = 0, ux = 0, t0 = 0, v = 0, id: number | null = null, movio = false
    escena.addEventListener('pointerdown', (e) => {
      if (e.button) return
      id = e.pointerId
      x0 = ux = e.clientX
      y0 = e.clientY
      t0 = e.timeStamp
      v = 0
      movio = false
    }, oye)
    escena.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return
      const dx = e.clientX - x0
      if (!agarrado && abs(dx) > 8 && abs(dx) > abs(e.clientY - y0)) {
        agarrado = movio = true
        escena.setPointerCapture?.(e.pointerId)
      }
      if (!agarrado) return
      v = 0.7 * v + 0.3 * ((e.clientX - ux) / max(1, e.timeStamp - t0))
      ux = e.clientX
      t0 = e.timeStamp
      arr = 46 * Math.tanh(dx / 150)
    }, oye)
    const soltar = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      id = null
      if (!agarrado) return
      agarrado = false
      const dx = ux - x0
      const vel = e.type === 'pointercancel' ? 0 : v
      if (abs(dx) > 46 || abs(vel) > 0.45) ir(dx + vel * 90 < 0 ? 1 : -1)
      if (quieto()) arr = 0
    }
    escena.addEventListener('pointerup', soltar, oye)
    escena.addEventListener('pointercancel', soltar, oye)
    // Un deslizamiento que termina sobre el timbre o el personaje no cuenta como toque.
    escena.addEventListener('click', (e) => {
      if (!movio) return
      movio = false
      e.stopPropagation()
      e.preventDefault()
    }, { capture: true, signal: fin.signal })
  }

  timbre.addEventListener('click', () => {
    sonarTimbre()
    tocarCampana()
    despierta()
  }, oye)

  toca.addEventListener('click', () => {
    if (vuelo.t >= 0) return
    const { toca: frases } = PORTADA.frases
    actor.saltar(170)
    actor.hacer(PORTADA.personaje === 'cuchara' || PORTADA.personaje === 'arepa' ? 'niega' : 'feliz', 1.1)
    decir(frases[pasoToca++ % frases.length])
    despierta()
  }, oye)

  portada.addEventListener('keydown', (e) => {
    const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (dir) ir(dir)
  }, oye)

  // Los ojos siguen el dedo o el mouse; al pasar por los utensilios, se mecen.
  let px: number | undefined
  const mirar = (e: PointerEvent) => {
    const paso = e.clientX - (px ?? e.clientX)
    px = e.clientX
    if (!vista || quieto()) return
    miro = performance.now()
    const c = portada.getBoundingClientRect()
    const enRiel = e.clientY - c.top - (local.m?.riel ?? 0)
    if (enRiel > -10 && enRiel < 130 * (local.m?.k ?? 1) && abs(paso) < 90) local.soplo(-paso * 2.2, e.clientX)
    const s = escena.getBoundingClientRect()
    actor.mirada = [(e.clientX - s.left - M.x) / 90, (e.clientY - (s.bottom - SUELO - (actor.t.alto - 56) * M.k)) / 90]
    actor.golpea = false
    despierta()
  }
  window.addEventListener('pointermove', mirar, pasivo)
  window.addEventListener('pointerdown', mirar, pasivo)
  window.addEventListener('scroll', () => {
    const d = window.scrollY - yAntes
    yAntes = window.scrollY
    if (!vista || quieto()) return
    miro = performance.now()
    actor.mirada = [0.25, d > 0 ? 1 : -1]
    actor.empujar(0, max(-0.6, min(0.6, -d / 60)))
    local.soplo(max(-26, min(26, d * 0.9)))
    despierta()
  }, pasivo)
  document.addEventListener('visibilitychange', despierta, oye)
  mq.addEventListener('change', despierta, oye)

  const enPantalla = new IntersectionObserver(([e]) => {
    vista = e.isIntersecting
    alVer(vista)
    despierta()
  }, { rootMargin: '-40px 0px 0px' })
  enPantalla.observe(portada)
  const tamano = new ResizeObserver(() => medir())
  tamano.observe(portada)
  tamano.observe(escena) // la ficha aparece cuando llega la carta y le quita alto
  void document.fonts?.ready.then(() => !fin.signal.aborted && medir())
  medir()

  return {
    ponerPlatos(nuevos: PlatoPortada[]) {
      const antesIds = platos.map((p) => `${p.id}:${p.src}`).join()
      platos = nuevos
      // La carta se vuelve a leer al volver a la pestaña: si no cambió nada, no se reinicia.
      if (antesIds === nuevos.map((p) => `${p.id}:${p.src}`).join()) return
      i = 0
      vuelo.t = -1
      vuelo.cola = 0
      alCambiar(0, 1)
      ponerImagen()
      if (!nuevos.length) return globo.classList.add('calla')
      decir(PORTADA.frases.hola.replace('{plato}', nuevos[0].nombre.charAt(0).toLowerCase() + nuevos[0].nombre.slice(1)))
      actor.empujar(30, 5)
      actor.hacer('feliz', 0.7)
      despierta()
    },
    ir,
    /** Al agregar al pedido: suena contento si es lo de hoy, resignado si no. */
    reaccionar(especial: boolean) {
      if (!vista) return
      tocarCampana()
      actor.hacer(especial || PORTADA.personaje !== 'cuchara' ? 'feliz' : 'resignada', 1.5)
      if (especial) actor.saltar()
      decir(especial ? PORTADA.frases.suma : PORTADA.frases.suma2)
      despierta()
    },
    destruir() {
      fin.abort()
      enPantalla.disconnect()
      tamano.disconnect()
      cancelAnimationFrame(cuadroId)
      clearTimeout(tGlobo)
      clearTimeout(tCola)
      clearInterval(guino)
    },
  }
}
