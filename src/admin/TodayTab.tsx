import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { formatMoney, groupByCategory, parsePrice } from '@/lib/order'
import type { Category, Dish } from '@/lib/types'
import { PlusIcon } from '@/ui/icons'
import { errorText, supabase } from './client'
import type { Dice } from './cuchara'
import { Hoja, type Confirm, type HojaHandle } from './Hoja'
import { BuscaIcon, SigueIcon } from './iconos'
import { EnBarra, Titulo } from './Marco'
import { Especial, Interruptor, Loza, plural } from './Plato'

type Props = {
  categories: Category[]
  dishes: Dish[]
  setDishes: React.Dispatch<React.SetStateAction<Dish[]>>
  reload: () => Promise<void>
  confirm: Confirm
  dice: Dice
  /** La barra de abajo, si esta pestaña está a la vista. */
  barra: HTMLElement | null
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function TodayTab({ categories, dishes, setDishes, reload, confirm, dice, barra }: Props) {
  const [query, setQuery] = useState('')
  const [especial, setEspecial] = useState(false)
  const [enTanda, setEnTanda] = useState(false)
  const [movido, setMovido] = useState(false)
  const lista = useRef<HTMLDivElement>(null)
  const nuevo = useRef<{ antes: Set<number>; name: string }>(null)
  const available = dishes.filter((d) => d.is_available).length
  const filtered = useMemo(() => (query.trim() ? dishes.filter((d) => fold(d.name).includes(fold(query.trim()))) : dishes), [dishes, query])
  const sections = useMemo(() => groupByCategory(categories, filtered), [categories, filtered])
  const puestos = useMemo(() => new Map(sections.flatMap((s) => s.dishes).map((d, i) => [d.id, i])), [sections])

  const toggle = async (dish: Dish, on: boolean) => {
    setMovido(true)
    setDishes((list) => list.map((d) => (d.id === dish.id ? { ...d, is_available: on } : d)))
    const { error } = await supabase.from('dishes').update({ is_available: on }).eq('id', dish.id)
    if (error) {
      setDishes((list) => list.map((d) => (d.id === dish.id ? { ...d, is_available: !on } : d)))
      dice(`No se guardó el cambio: ${errorText(error)}`, 'niega')
    }
  }

  const setAll = async (on: boolean) => {
    const { error } = await supabase.from('dishes').update({ is_available: on, ...(on ? {} : { is_special: false }) }).eq('is_available', !on)
    if (error) throw error
    setMovido(true)
    await reload()
  }

  // Los platos se apagan uno tras otro, no todos de golpe.
  const newDay = async () => {
    setQuery('')
    setEnTanda(true)
    try {
      await setAll(false)
      dice('¡Nuevo día! Todo quedó apagado. Prende lo que hay hoy.')
    } catch (e) {
      dice(`No se pudo: ${errorText(e)}`, 'niega')
      throw e
    } finally {
      window.setTimeout(() => setEnTanda(false), 1100)
    }
  }

  const allOn = async () => {
    if (!(await confirm({ title: '¿Mostrar todos los platos?', description: 'Todos los platos del catálogo aparecerán en el menú de hoy.', action: 'Mostrar todo' }))) return
    try {
      await setAll(true)
      dice('Todos los platos están visibles')
    } catch (e) {
      dice(`No se pudo: ${errorText(e)}`, 'niega')
    }
  }

  const agregado = (name: string) => {
    nuevo.current = { antes: new Set(dishes.map((d) => d.id)), name }
    setQuery('')
    dice(`«${name}» ya está en el menú`)
    reload()
  }
  // Cuando la carta vuelve con el especial recién agregado, se baja hasta él.
  useEffect(() => {
    const n = nuevo.current
    const plato = n && dishes.find((d) => d.name === n.name && !n.antes.has(d.id))
    if (!plato) return
    nuevo.current = null
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    lista.current?.querySelector(`[data-id="${plato.id}"]`)?.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' })
  }, [dishes])

  return (
    <div className="hoy">
      <section className="tarjeta azul">
        <h2>{available ? `${plural(available, 'plato', 'platos')} en el menú de hoy` : 'El menú de hoy está vacío'}</h2>
        <p>Cada mañana: desliza para empezar de cero y luego prende lo que hay hoy. Los clientes lo ven al instante.</p>
        <Desliza onConfirm={newDay} confirm={confirm} dice={dice} />
      </section>

      <div>
        <div className="busca">
          <label>
            <span className="solo-lector">Buscar plato</span>
            <BuscaIcon />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar plato" autoComplete="off" enterKeyHint="search" />
          </label>
          <button type="button" className="enlace" onClick={allOn}>Mostrar todo</button>
        </div>
        <div className="grupos" ref={lista}>
          {sections.length === 0 ? <p className="vacio">{dishes.length ? `Ningún plato se llama «${query.trim()}».` : 'Todavía no hay platos. Crea el primero en «Platos».'}</p> : null}
          {sections.map((s) => (
            <section key={String(s.id)} className="grupo">
              <Titulo nota={`${s.dishes.filter((d) => d.is_available).length} de ${s.dishes.length}`}>{s.name}</Titulo>
              <ul role="list">
                {s.dishes.map((d) => (
                  <li key={d.id}>
                    <label className="plato" data-id={d.id} style={enTanda ? ({ '--d': `${Math.min(puestos.get(d.id) ?? 0, 12) * 45}ms` } as CSSProperties) : undefined}>
                      <Loza nombre={d.name} foto={d.image_url} />
                      <span><b>{d.name}</b><small>{formatMoney(d.price)}{d.is_special ? <Especial /> : null}</small></span>
                      <Interruptor aria-label={`${d.name}, hoy`} checked={d.is_available} onChange={(e) => toggle(d, e.target.checked)} />
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <EnBarra barra={barra}>
        <p>{available ? <><strong key={available} className={movido ? 'brinca' : undefined}>{available}</strong> de {dishes.length} hoy</> : 'Prende lo que hay hoy'}</p>
        <button type="button" className="boton" onClick={() => setEspecial(true)}><PlusIcon className="i" />Especial</button>
      </EnBarra>
      {especial ? <QuickSpecial categories={categories} dice={dice} onAdded={agregado} alCerrar={() => setEspecial(false)} /> : null}
    </div>
  )
}

const TEXTOS = {
  quieta: 'Desliza para empezar un nuevo día',
  arrastra: 'Desliza para empezar un nuevo día',
  apagando: 'Apagando todo…',
  lista: 'Nuevo día listo',
  fallo: 'No se pudo. Intenta otra vez',
}

/** Hay que llevar el botón hasta el final: un toque suelto no apaga el menú. Con teclado, pregunta. */
function Desliza({ onConfirm, confirm, dice }: { onConfirm: () => Promise<void>; confirm: Confirm; dice: Dice }) {
  const [fase, setFase] = useState<keyof typeof TEXTOS>('quieta')
  const boton = useRef<HTMLButtonElement>(null)
  const arrastre = useRef<{ id: number; x: number; recorre: number; p: number }>(null)
  const ignoraClic = useRef(false)
  const vuelta = useRef(0)
  useEffect(() => () => window.clearTimeout(vuelta.current), [])
  const ocupada = fase === 'apagando' || fase === 'lista'
  const pon = (p: number) => boton.current?.style.setProperty('--p', String(p))

  const completa = async () => {
    setFase('apagando')
    pon(1)
    let queda: 'lista' | 'fallo' = 'lista'
    try {
      await onConfirm()
    } catch {
      queda = 'fallo'
      pon(0)
    }
    setFase(queda)
    window.clearTimeout(vuelta.current)
    vuelta.current = window.setTimeout(() => {
      pon(0)
      setFase('quieta')
    }, 2200)
  }
  const suelta = (e: React.PointerEvent) => {
    const a = arrastre.current
    if (!a || e.pointerId !== a.id) return
    arrastre.current = null
    window.setTimeout(() => { ignoraClic.current = false }, 60) // el clic que llega al soltar no cuenta
    if (a.p > 0.88 && e.type === 'pointerup') return void completa()
    setFase('quieta')
    pon(0)
  }

  return (
    <button
      ref={boton}
      type="button"
      className={`desliza ${fase === 'arrastra' ? '' : 'suelta'} ${ocupada ? 'lista' : ''}`}
      aria-disabled={ocupada}
      onPointerDown={(e) => {
        ignoraClic.current = false
        if (ocupada || arrastre.current || !(e.target as Element).closest('em')) return
        window.clearTimeout(vuelta.current)
        arrastre.current = { id: e.pointerId, x: e.clientX, recorre: e.currentTarget.clientWidth - 64, p: 0 }
        e.currentTarget.setPointerCapture(e.pointerId)
        setFase('arrastra')
      }}
      onPointerMove={(e) => {
        const a = arrastre.current
        if (!a || e.pointerId !== a.id) return
        a.p = Math.max(0, Math.min(1, (e.clientX - a.x) / a.recorre))
        if (a.p > 0.04) ignoraClic.current = true
        pon(a.p)
      }}
      onPointerUp={suelta}
      onPointerCancel={suelta}
      onClick={async (e) => {
        if (ignoraClic.current || ocupada) return
        if (e.detail) return dice('Desliza hasta el final para apagar todo.', 'resignada')
        if (await confirm({ title: '¿Empezar un nuevo día?', description: 'Los platos de hoy se apagan y dejan de ser especiales.', action: 'Empezar' })) completa()
      }}
    >
      <i />
      <span>{TEXTOS[fase]}</span>
      <em><SigueIcon /></em>
    </button>
  )
}

function QuickSpecial({ categories, dice, onAdded, alCerrar }: { categories: Category[]; dice: Dice; onAdded: (name: string) => void; alCerrar: () => void }) {
  const hoja = useRef<HojaHandle>(null)
  const nombre = useRef<HTMLInputElement>(null)
  const precio = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [category, setCategory] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [falta, setFalta] = useState('')
  const [reclama, setReclama] = useState(false)
  const value = parsePrice(price)

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (!name.trim() || value == null) {
      setFalta('Escribe el nombre y el precio')
      setReclama(true)
      ;(name.trim() ? precio : nombre).current?.focus()
      return
    }
    setFalta('')
    setBusy(true)
    const { error } = await supabase.from('dishes').insert({
      name: name.trim(),
      price: value,
      category_id: category ? Number(category) : null,
      is_available: true,
      is_special: true,
      sort_order: 0,
    })
    setBusy(false)
    if (error) {
      const texto = `No se pudo agregar: ${errorText(error)}`
      setFalta(texto)
      dice(texto, 'niega')
      return
    }
    hoja.current?.cerrar()
    onAdded(name.trim())
  }

  return (
    <Hoja
      ref={hoja}
      titulo="Especial rápido"
      onSubmit={add}
      alCerrar={alCerrar}
      falta={falta}
      pie={<button className="boton entero" aria-disabled={busy}>{busy ? 'Agregando…' : 'Agregar al menú de hoy'}</button>}
    >
      <p>Agrega un plato nuevo y queda visible de una vez, marcado como «Especial del día».</p>
      <label className="campo">
        <span>Nombre</span>
        <input ref={nombre} className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Ej.: Sancocho de gallina" autoComplete="off" aria-invalid={reclama && !name.trim()} />
      </label>
      <div className="dos">
        <label className="campo">
          <span>Precio</span>
          <input ref={precio} className="input" value={price} onChange={(e) => setPrice(e.target.value)} onBlur={() => { if (value != null) setPrice(formatMoney(value)) }} inputMode="numeric" placeholder="$18.000" autoComplete="off" aria-invalid={reclama && value == null} />
        </label>
        <label className="campo">
          <span>Categoría</span>
          <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Sin categoría</option>
            {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </label>
      </div>
    </Hoja>
  )
}
