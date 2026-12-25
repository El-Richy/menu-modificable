import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GlassButton, GlassCard } from '@/components/liquid-glass'
import { publicClient } from '@/lib/supabase'
import { cartCount, cartLines, cartTotal, groupByCategory, nextQty, packCart, setQty, unpackCart, type Cart } from '@/lib/order'
import type { Category, Dish, Settings } from '@/lib/types'
import { Backdrop } from '@/ui/Backdrop'
import { AnimatedMoney } from '@/ui/AnimatedNumber'
import { BagIcon, ClockIcon } from '@/ui/icons'
import { DishCard } from './DishCard'
import { CartSheet } from './CartSheet'
import { flyToOrder } from './flyToOrder'
import { Portada, type PortadaHandle } from '@/portada/Portada'
import { PORTADA } from '@/portada/config'
import { platosDeHoy } from '@/portada/hoy'

const CART_KEY = 'menu-carrito'
const supabase = publicClient()

type Status = 'loading' | 'ready' | 'error'

export function MenuApp() {
  const [status, setStatus] = useState<Status>('loading')
  const [settings, setSettings] = useState<Settings | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [dishes, setDishes] = useState<Dish[]>([])
  const [cart, setCart] = useState<Cart>(() => unpackCart(localStorage.getItem(CART_KEY), Date.now()))
  const [open, setOpen] = useState(false)
  const [bump, setBump] = useState(0)
  const [active, setActive] = useState<number | null>(null)

  const load = useCallback(async () => {
    const [s, c, d] = await Promise.all([
      supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('categories').select('id,name,sort_order,is_example').order('sort_order'),
      supabase.from('dishes').select('*').eq('is_available', true).order('sort_order'),
    ])
    if (s.error || c.error || d.error) {
      setStatus((prev) => (prev === 'ready' ? prev : 'error'))
      return
    }
    setSettings(s.data as Settings)
    setCategories(c.data as Category[])
    setDishes(d.data as Dish[])
    setStatus('ready')
  }, [])

  // Carga inicial + actualización en vivo cuando el dueño cambia el menú.
  useEffect(() => {
    load()
    let timer: number | undefined
    const refresh = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(load, 250)
    }
    const channel = supabase
      .channel('menu-en-vivo')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'settings' }, refresh)
      .subscribe()
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      supabase.removeChannel(channel)
    }
  }, [load])

  useEffect(() => {
    localStorage.setItem(CART_KEY, packCart(cart, Date.now()))
  }, [cart])

  const name = settings?.restaurant_name?.trim() || 'Mi Restaurante'
  useEffect(() => {
    document.title = `${name} · Menú del día`
  }, [name])

  const sections = useMemo(() => groupByCategory(categories, dishes), [categories, dishes])
  const lines = useMemo(() => cartLines(cart, dishes), [cart, dishes])
  const count = cartCount(lines)
  const total = cartTotal(lines)
  const hoy = useMemo(() => platosDeHoy(sections, PORTADA.dibujos), [sections])
  const portada = useRef<PortadaHandle>(null)

  const change = (id: number, delta: number, photo?: HTMLElement | null) => {
    setCart((c) => setQty(c, id, nextQty(c[id] ?? 0, delta)))
    if (delta <= 0) return
    portada.current?.reaccionar(dishes.some((d) => d.id === id && d.is_special))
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
      { rootMargin: '-120px 0px -60% 0px' },
    )
    sectionRefs.current.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [sections])

  const goTo = (id: number | null) => {
    const el = sectionRefs.current.get(String(id))
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 92, behavior: reduce ? 'auto' : 'smooth' })
  }

  const today = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Bogota' }).format(new Date())

  return (
    <>
      <Backdrop />
      <a href="#menu" className="skip-link">Saltar al menú</a>
      <Portada
        ref={portada}
        nombre={settings ? name : ''}
        lema={settings?.tagline}
        logo={settings?.logo_url}
        fecha={today}
        platos={hoy}
        onAgregar={(id, foto) => change(id, 1, foto)}
      />
      {settings && (settings.tagline || settings.opening_hours || settings.notes) ? (
        <div className="bajo-portada mx-auto max-w-6xl px-4 pt-4 sm:px-6">
          {settings.tagline ? <p className="hero-tagline">{settings.tagline}</p> : null}
          {settings.opening_hours ? (
            <p className="hero-hours"><ClockIcon /> {settings.opening_hours}</p>
          ) : null}
          {settings.notes ? <p className="notes">{settings.notes}</p> : null}
        </div>
      ) : null}

      {sections.length > 1 ? (
        <nav className="cat-bar" aria-label="Categorías">
          <div className="cat-bar-inner">
            {sections.map((s) => (
              <button key={String(s.id)} type="button" className="cat-chip" aria-current={active === s.id ? 'true' : undefined} onClick={() => goTo(s.id)}>
                {s.name}
                <span className="cat-chip-count">{s.dishes.length}</span>
              </button>
            ))}
          </div>
        </nav>
      ) : null}

      <main id="menu" className="mx-auto max-w-6xl px-4 pb-40 sm:px-6">
        {status === 'loading' ? <Skeleton /> : null}
        {status === 'error' ? (
          <EmptyState title="No pudimos cargar el menú" text="Revisa tu conexión e inténtalo de nuevo." action={<GlassButton onClick={() => load()}>Reintentar</GlassButton>} />
        ) : null}
        {status === 'ready' && sections.length === 0 ? (
          <EmptyState
            title="Estamos preparando el menú de hoy"
            text="Vuelve en un ratico: en cuanto el menú esté listo aparece aquí solito."
          />
        ) : null}
        {sections.map((section, si) => (
          <section
            key={String(section.id)}
            data-section={String(section.id)}
            ref={(el) => {
              if (el) sectionRefs.current.set(String(section.id), el)
              else sectionRefs.current.delete(String(section.id))
            }}
            className="mt-8 first:mt-2"
            aria-labelledby={`sec-${section.id}`}
          >
            <h2 id={`sec-${section.id}`} className="section-title fade-up" style={{ animationDelay: `${si * 60}ms` }}>
              {section.name}
            </h2>
            <ul className="dish-grid" role="list">
              {section.dishes.map((dish, i) => (
                <li key={dish.id} className="card-in" style={{ animationDelay: `${Math.min(i, 10) * 55 + si * 40}ms` }}>
                  <DishCard dish={dish} qty={cart[dish.id] ?? 0} onChange={(d, photo) => change(dish.id, d, photo)} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      <div className={`cart-bar ${count > 0 ? 'is-visible' : ''}`} aria-hidden={count === 0}>
        <GlassButton
          material="tinted"
          size="xl"
          className="cart-bar-btn bg-[#c2410c] text-white"
          onClick={() => setOpen(true)}
          tabIndex={count === 0 ? -1 : 0}
          icon={
            <span key={bump} className="cart-bar-badge bump">
              <BagIcon className="size-5" />
              <span className="cart-bar-count">{count}</span>
            </span>
          }
          iconPosition="start"
        >
          <span className="flex items-baseline gap-2">
            Ver pedido <span aria-hidden>·</span> <AnimatedMoney value={total} className="tabular-nums" />
          </span>
        </GlassButton>
      </div>

      <CartSheet
        open={open}
        onClose={() => setOpen(false)}
        lines={lines}
        settings={settings}
        onChange={change}
        onClear={() => setCart({})}
      />

      <footer className="pb-28 text-center text-xs text-neutral-600">
        <p className="foot-pill">{name} · Haz tu pedido por WhatsApp</p>
      </footer>
    </>
  )
}

function Skeleton() {
  return (
    <ul className="dish-grid mt-4" aria-label="Cargando menú">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className="skeleton" />
      ))}
    </ul>
  )
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="empty fade-up">
      <GlassCard className="mx-auto max-w-md p-8 text-center" blur={8}>
        <div className="empty-plate" aria-hidden>
          <span>🍽️</span>
        </div>
        <h2 className="mt-4 text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm opacity-75">{text}</p>
        {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
      </GlassCard>
    </div>
  )
}
