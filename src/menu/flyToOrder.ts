// El plato salta de su foto al pedido: una copia redonda de la foto («un platico») hace un arco
// hasta la bolsa de la barra flotante. Es puro adorno: el pedido ya cambió al tocar, y esto no
// recibe toques ni se anuncia.

const DURATION = 620
const SIZE = 112 // px, diámetro máximo al despegar
const LANDED = 26 // px, diámetro al llegar a la bolsa
const HOP = 80 // px que sube sobre la foto antes de caer
const STEPS = 24

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Dónde queda la bolsa cuando la barra ya subió. En el primer plato la barra todavía está
 * escondida bajo la pantalla, así que no sirve medir dónde está ahora.
 */
function bagCenter(bag: Element, bar: HTMLElement) {
  const b = bag.getBoundingClientRect()
  const r = bar.getBoundingClientRect()
  const top = window.innerHeight - parseFloat(getComputedStyle(bar).bottom) - bar.offsetHeight
  return { x: b.left + b.width / 2, y: top + (b.top - r.top) + b.height / 2 }
}

export function flyToOrder(photo: HTMLElement, onLand: () => void) {
  const bar = document.querySelector<HTMLElement>('.cart-bar')
  const bag = bar?.querySelector('.cart-bar-badge')
  if (!bar || !bag || !photo.isConnected || reduced() || !('animate' in photo)) return onLand()

  const from = photo.getBoundingClientRect()
  const size = Math.min(SIZE, from.height)
  // Si la foto quedó fuera de la pantalla, el salto sale desde el borde.
  const start = { x: from.left + from.width / 2, y: Math.min(Math.max(from.top + from.height / 2, size / 2), window.innerHeight - size / 2) }
  const end = bagCenter(bag, bar)
  // El punto de control que hace subir la curva justo HOP px, esté la bolsa cerca o lejos (sin salirse por arriba).
  const rise = Math.min(HOP, Math.max(0, start.y - size / 2))
  const peak = { x: start.x + (end.x - start.x) * 0.3, y: start.y - rise - Math.sqrt(rise * (rise + Math.max(0, end.y - start.y))) }

  const dot = document.createElement('div')
  dot.className = 'fly-dish'
  dot.setAttribute('aria-hidden', 'true')
  dot.style.width = dot.style.height = `${size}px`
  const img = photo.querySelector('img')
  // Un dibujo ya trae su plato y su forma: salta tal cual, sin recortarlo en redondo.
  if (img?.dataset.libre !== undefined) dot.classList.add('libre')
  if (img) {
    const copy = document.createElement('img')
    copy.src = img.currentSrc || img.src
    copy.alt = ''
    dot.append(copy)
  } else {
    dot.append(photo.querySelector('.dish-media-empty')?.textContent ?? '')
  }
  document.body.append(dot)

  // Curva de Bézier muestreada: sale despacio y cae acelerando, como algo con peso.
  const frames = Array.from({ length: STEPS + 1 }, (_, i) => {
    const u = i / STEPS
    const t = 0.45 * u + 0.55 * u * u
    const x = (1 - t) ** 2 * start.x + 2 * (1 - t) * t * peak.x + t * t * end.x
    const y = (1 - t) ** 2 * start.y + 2 * (1 - t) * t * peak.y + t * t * end.y
    // Despega de la foto (crece un poco) y se va encogiendo hasta caber en la bolsa.
    const scale = u < 0.15 ? 0.75 + (u / 0.15) * 0.3 : 1.05 + ((u - 0.15) / 0.85) * (LANDED / size - 1.05)
    return { transform: `translate3d(${x - size / 2}px, ${y - size / 2}px, 0) scale(${scale})`, opacity: u === 0 ? 0 : 1 }
  })

  const done = () => {
    dot.remove()
    onLand()
  }
  dot.animate(frames, { duration: DURATION, easing: 'linear', fill: 'both' }).finished.then(done, done)
}
