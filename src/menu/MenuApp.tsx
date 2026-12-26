import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { guardar, leer } from '@/lib/almacen'
import { useAtras } from '@/lib/atras'
import { cartCount, cartLines, cartTotal, groupByCategory, mergeChanges, nextQty, packCart, reviewCart, setQty, unpackCart, unpackSavedAt, unpackSeen, type Cart, type CartChange } from '@/lib/order'
import type { Category, Dish, Settings } from '@/lib/types'
import { AnimatedMoney } from '@/ui/AnimatedNumber'
import { ClockIcon } from '@/ui/icons'
import { DishCard } from './DishCard'
import { CartChanges } from './CartChanges'
import { escucharMenu, leerMenu, type Menu } from './datos'
import { CartSheet } from './CartSheet'
import { Asomado, type AsomadoHandle } from './Asomado'
import { flyToOrder } from './flyToOrder'
import { Portada, type PortadaHandle } from '@/portada/Portada'
import { ESTILO_NEGOCIO } from '@/portada/colores'
import { PORTADA } from '@/portada/config'
import { buscaImagen, platoGrande, platosDeHoy } from '@/portada/hoy'
import './carta.css'

const CART_KEY = 'menu-carrito'
const imagen = buscaImagen(PORTADA.dibujos)

type Status = 'loading' | 'ready' | 'error'

export function MenuApp() {
  const [status, setStatus] = useState<Status>('loading')
  const [settings, setSettings] = useState<Settings | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [dishes, setDishes] = useState<Dish[]>([])
  const [cart, setCart] = useState<Cart>(() => unpackCart(leer(CART_KEY), Date.now()))
  const seen = useRef(unpackSeen(leer(CART_KEY)))
  const savedAt = useRef<number>(null)
  savedAt.current ??= unpackSavedAt(leer(CART_KEY), Date.now())
  const [changes, setChanges] = useState<CartChange[]>([])
  const [open, setOpen] = useState(false)
  const [bump, setBump] = useState(0)
  // undefined: aún no se ha bajado, va la primera. null: los platos sin categoría («Otros»).
  const [active, setActive] = useState<number | null>()
  const cerrarHoja = useCallback(() => setOpen(false), [])
  useAtras(open, cerrarHoja)

  const load = useCallback(async () => {
    let menu: Menu
    try {
      menu = await leerMenu()
    } catch {
      setStatus((prev) => (prev === 'ready' ? prev : 'error'))
      return
    }
    setSettings(menu.settings)
    setCategories(menu.categories)
    setDishes(menu.dishes)
    setStatus('ready')
  }, [])
  const reintentar = useCallback(() => {
    setStatus('loading')
    load()
  }, [load])

  useEffect(() => { load() }, [load])

  // Sin menú y vuelve la señal, o la persona vuelve a la pestaña: se intenta solo.
  useEffect(() => {
    if (status !== 'error') return
    const otra = () => { if (document.visibilityState === 'visible') reintentar() }
    window.addEventListener('online', otra)
    document.addEventListener('visibilitychange', otra)
    return () => {
      window.removeEventListener('online', otra)
      document.removeEventListener('visibilitychange', otra)
    }
  }, [status, reintentar])

  // Actualización en vivo cuando el dueño cambia el menú.
  const listo = status === 'ready'
  useEffect(() => {
    if (!listo) return
    let timer: number | undefined
    const refresh = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(load, 250)
    }
    const callar = escucharMenu(refresh)
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      callar()
    }
  }, [listo, load])

  // Si un plato del pedido se agota o cambia de precio, se avisa: nada desaparece en silencio.
  useEffect(() => {
    if (status !== 'ready') return
    const r = reviewCart(cart, seen.current, dishes)
    seen.current = r.seen
    if (!r.changes.length) return
    setCart(r.cart)
    setChanges((prev) => mergeChanges(prev, r.changes))
  }, [cart, dishes, status])

  useEffect(() => {
    guardar(CART_KEY, packCart(cart, savedAt.current ?? Date.now(), seen.current))
  }, [cart])

  const name = settings?.restaurant_name?.trim() ?? ''
  useEffect(() => {
    document.title = name ? `${name} · Menú del día` : 'Menú del día'
  }, [name])

  const sections = useMemo(() => groupByCategory(categories, dishes), [categories, dishes])
  const lines = useMemo(() => cartLines(cart, dishes), [cart, dishes])
  const count = cartCount(lines)
  const total = cartTotal(lines)
  const hoy = useMemo(() => platosDeHoy(sections, PORTADA.dibujos), [sections])
  const portada = useRef<PortadaHandle>(null)
  const asomado = useRef<AsomadoHandle>(null)
  const [enPortada, setEnPortada] = useState(true)

  const change = (id: number, delta: number, photo?: HTMLElement | null) => {
    savedAt.current = Date.now()
    setCart((c) => setQty(c, id, nextQty(c[id] ?? 0, delta)))
    if (delta <= 0) return
    const especial = dishes.some((d) => d.id === id && d.is_special)
    portada.current?.reaccionar(especial)
    // Con el primer plato la barra apenas aparece: se espera a que el personaje esté.
    requestAnimationFrame(() => asomado.current?.reaccionar(especial))
    const land = () => setBump((b) => b + 1)
    // Desde la carta, la bolsa responde cuando el plato aterriza. Un cuadro después: la barra ya está pintada.
    if (photo && nextQty(cart[id] ?? 0, delta) > (cart[id] ?? 0)) requestAnimationFrame(() => flyToOrder(photo, land))
    else land()
  }

  // Resalta la categoría visible en la barra de categorías.
  const sectionRefs = useRef(new Map<string, HTMLElement>())
  useEffect(() => {
    if (!sections.length) return
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (top) setActive(Number((top.target as HTMLElement).dataset.section) || null)
      },
      { rootMargin: '-100px 0px -60% 0px' },
    )
    sectionRefs.current.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [sections])

  // La tira de categorías acompaña: la activa queda a la vista.
  const tira = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const caja = tira.current
    const b = caja?.querySelector<HTMLElement>('[aria-current]')
    if (!caja || !b) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    caja.scrollTo({ left: b.offsetLeft - (caja.clientWidth - b.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' })
  }, [active])

  const goTo = (id: number | null) => {
    const el = sectionRefs.current.get(String(id))
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 78, behavior: reduce ? 'auto' : 'smooth' })
  }

  const today = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Bogota' }).format(new Date())

  const tarjeta = (dish: Dish, grande = false) => {
    const { src, dibujo } = imagen(dish)
    return (
      <DishCard
        key={dish.id}
        dish={dish}
        src={src}
        dibujo={dibujo}
        rueda={!src || !PORTADA.quietos.includes(src)}
        grande={grande}
        qty={cart[dish.id] ?? 0}
        onChange={(d, photo) => change(dish.id, d, photo)}
      />
    )
  }

  return (
    <div className="menu" style={ESTILO_NEGOCIO}>
      <a href="#menu" className="skip-link">Saltar al menú</a>
      <Portada
        ref={portada}
        nombre={name}
        lema={settings?.tagline}
        logo={settings?.logo_url}
        fecha={today}
        platos={hoy}
        cargando={status === 'loading'}
        onAgregar={(id, foto) => change(id, 1, foto)}
        onVista={setEnPortada}
      />

      <div className="carta">
        {sections.length > 1 ? (
          <nav className="chips" aria-label="Categorías">
            <div ref={tira}>
              {sections.map((s, i) => (
                <button key={String(s.id)} type="button" aria-current={(active === undefined ? i === 0 : active === s.id) ? 'true' : undefined} onClick={() => goTo(s.id)}>
                  {s.name}
                </button>
              ))}
            </div>
          </nav>
        ) : null}

        <main id="menu" className="lista">
          {settings && (settings.opening_hours || settings.notes) ? (
            <div className="avisos">
              {settings.notes ? <p>{settings.notes}</p> : null}
              {settings.opening_hours ? <p><ClockIcon /> {settings.opening_hours}</p> : null}
            </div>
          ) : null}
          {status === 'loading' ? <Skeleton /> : null}
          {status === 'error' ? (
            <EmptyState title="No pudimos cargar el menú" text="Revisa tu conexión e inténtalo de nuevo." action={<button type="button" className="mas" onClick={reintentar}>Reintentar</button>} />
          ) : null}
          {status === 'ready' && sections.length === 0 ? (
            <EmptyState
              title="Estamos preparando el menú de hoy"
              text="Vuelve en un ratico: en cuanto el menú esté listo aparece aquí solito."
            />
          ) : null}
          {sections.map((section) => {
            const grande = platoGrande(section.dishes, imagen)
            const filas = section.dishes.filter((d) => d !== grande)
            return (
              <section
                key={String(section.id)}
                data-section={String(section.id)}
                ref={(el) => {
                  if (el) sectionRefs.current.set(String(section.id), el)
                  else sectionRefs.current.delete(String(section.id))
                }}
                aria-labelledby={`sec-${section.id}`}
              >
                <h2 id={`sec-${section.id}`}>{section.name}</h2>
                <div className={`rejilla ${grande && filas.length ? 'dos' : ''}`}>
                  {grande ? tarjeta(grande, true) : null}
                  {filas.length ? <div className="filas">{filas.map((d) => tarjeta(d))}</div> : null}
                </div>
              </section>
            )
          })}
        </main>

        <footer className="pie">{settings?.tagline ? <span>{settings.tagline}</span> : null}{name ? `${name} · ` : ''}Haz tu pedido por WhatsApp</footer>
      </div>

      {changes.length > 0 && !open ? (
        <div className={`cambios-flota ${count > 0 ? 'con-barra' : ''}`}><CartChanges changes={changes} onSeen={() => setChanges([])} /></div>
      ) : null}

      <div className={`cart-bar ${count > 0 ? 'is-visible' : ''}`} aria-hidden={count === 0}>
        <Asomado ref={asomado} activo={count > 0 && !enPortada} />
        <button type="button" onClick={() => setOpen(true)} tabIndex={count === 0 ? -1 : 0}>
          <span key={bump} className="cart-bar-badge bump">{count}</span>
          Ver pedido
          <AnimatedMoney value={total} className="total" />
        </button>
      </div>

      <CartSheet
        open={open}
        onClose={cerrarHoja}
        lines={lines}
        settings={settings}
        changes={changes}
        onSeen={() => setChanges([])}
        onChange={change}
        onClear={() => { setCart({}); setChanges([]) }}
      />
    </div>
  )
}

function Skeleton() {
  return (
    <div className="cargando" role="status" aria-label="Cargando menú">
      {Array.from({ length: 4 }, (_, i) => <div key={i} />)}
    </div>
  )
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="vacio fade-up">
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  )
}
