import { useRef, useState } from 'react'
import { formatMoney, groupByCategory, parsePrice } from '@/lib/order'
import type { Category, Dish } from '@/lib/types'
import { EditIcon, PlusIcon, TrashIcon } from '@/ui/icons'
import { errorText, supabase } from './client'
import type { Dice } from './cuchara'
import { Hoja, type Confirm, type HojaHandle } from './Hoja'
import { FlechaIcon } from './iconos'
import { ImageField } from './ImageField'
import { EnBarra, Titulo } from './Marco'
import { Especial, Interruptor, Loza, plural } from './Plato'

type Props = {
  categories: Category[]
  dishes: Dish[]
  reload: () => Promise<void>
  confirm: Confirm
  dice: Dice
  /** La barra de abajo, si esta pestaña está a la vista. */
  barra: HTMLElement | null
}

type Draft = {
  id?: number
  name: string
  description: string
  price: string
  category_id: string
  image_url: string
  sort_order: string
  is_available: boolean
  is_special: boolean
}

const emptyDraft = (categoryId = ''): Draft => ({ name: '', description: '', price: '', category_id: categoryId, image_url: '', sort_order: '0', is_available: true, is_special: false })

export function DishesTab({ categories, dishes, reload, confirm, dice, barra }: Props) {
  const [editando, setEditando] = useState<Draft | null>(null)
  const sections = groupByCategory(categories, dishes)
  const examples = dishes.filter((d) => d.is_example).length + categories.filter((c) => c.is_example).length

  const edit = (d: Dish) =>
    setEditando({
      id: d.id,
      name: d.name,
      description: d.description,
      price: formatMoney(d.price),
      category_id: d.category_id ? String(d.category_id) : '',
      image_url: d.image_url ?? '',
      sort_order: String(d.sort_order),
      is_available: d.is_available,
      is_special: d.is_special,
    })

  const removeExamples = async () => {
    if (!(await confirm({ title: '¿Borrar los datos de ejemplo?', description: 'Se borran los platos y categorías marcados como ejemplo.', action: 'Borrar ejemplos', peligro: true }))) return
    const a = await supabase.from('dishes').delete().eq('is_example', true)
    const b = await supabase.from('categories').delete().eq('is_example', true)
    if (a.error || b.error) return dice(`No se pudo: ${errorText(a.error ?? b.error)}`, 'niega')
    dice('Ejemplos borrados')
    reload()
  }

  return (
    <>
      {examples > 0 ? (
        <div className="ejemplos">
          <p>Tienes datos de ejemplo para que veas cómo luce. Bórralos cuando cargues los tuyos.</p>
          <button type="button" className="rojo" onClick={removeExamples}>Borrar ejemplos</button>
        </div>
      ) : null}

      <CategoriesPanel categories={categories} reload={reload} confirm={confirm} dice={dice} />

      <div className="grupos">
        {dishes.length === 0 ? <p className="vacio">Todavía no hay platos. Crea el primero con «Nuevo plato».</p> : null}
        {sections.map((s) => (
          <section key={String(s.id)} className="grupo">
            <Titulo nota={plural(s.dishes.length, 'plato', 'platos')}>{s.name}</Titulo>
            <ul role="list">
              {s.dishes.map((d) => (
                <li key={d.id}>
                  <button type="button" className="plato" onClick={() => edit(d)}>
                    <Loza nombre={d.name} foto={d.image_url} />
                    <span><b>{d.name}</b><small>{formatMoney(d.price)}<span>{d.is_available ? 'Visible hoy' : 'Oculto hoy'}</span>{d.is_special ? <Especial /> : null}</small></span>
                    <span className="lapiz"><EditIcon className="i" /><span className="solo-lector">Editar</span></span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <EnBarra barra={barra}>
        <p>{plural(dishes.length, 'plato', 'platos')}</p>
        <button type="button" className="boton" onClick={() => setEditando(emptyDraft(categories[0] ? String(categories[0].id) : ''))}><PlusIcon className="i" />Nuevo plato</button>
      </EnBarra>
      {editando ? <DishEditor inicial={editando} categories={categories} reload={reload} confirm={confirm} dice={dice} alCerrar={() => setEditando(null)} /> : null}
    </>
  )
}

function DishEditor({ inicial, categories, reload, confirm, dice, alCerrar }: { inicial: Draft; categories: Category[]; reload: () => Promise<void>; confirm: Confirm; dice: Dice; alCerrar: () => void }) {
  const hoja = useRef<HojaHandle>(null)
  const nombre = useRef<HTMLInputElement>(null)
  const precio = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState(inicial)
  const [busy, setBusy] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [falta, setFalta] = useState('')
  const [reclama, setReclama] = useState(false)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }))
  const price = parsePrice(draft.price)

  // Lo que falla se dice en la hoja y también en la barra, por si la hoja ya se cerró.
  const fallo = (texto: string) => {
    setFalta(texto)
    dice(texto, 'niega')
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || subiendo) return
    if (!draft.name.trim() || price == null) {
      setFalta('Escribe el nombre y el precio')
      setReclama(true)
      ;(draft.name.trim() ? precio : nombre).current?.focus()
      return
    }
    const foto = draft.image_url.trim()
    if (foto && foto !== inicial.image_url && !foto.startsWith('https://')) return setFalta('El enlace de la foto debe empezar por https://')
    setFalta('')
    setBusy(true)
    const row = {
      name: draft.name.trim(),
      description: draft.description.trim(),
      price,
      category_id: draft.category_id ? Number(draft.category_id) : null,
      image_url: foto || null,
      sort_order: Number(draft.sort_order) || 0,
      is_available: draft.is_available,
      is_special: draft.is_special,
    }
    const { error } = draft.id ? await supabase.from('dishes').update(row).eq('id', draft.id) : await supabase.from('dishes').insert(row)
    setBusy(false)
    if (error) return fallo(`No se pudo guardar: ${errorText(error)}`)
    hoja.current?.cerrar()
    dice(draft.id ? 'Plato actualizado' : 'Plato creado')
    reload()
  }

  const remove = async () => {
    if (!(await confirm({ title: `¿Borrar «${inicial.name}»?`, description: 'Se borra del catálogo. Si solo no lo hay hoy, mejor apágalo en «Hoy».', action: 'Borrar', peligro: true }))) return
    const { error } = await supabase.from('dishes').delete().eq('id', inicial.id!)
    if (error) return fallo(`No se pudo borrar: ${errorText(error)}`)
    hoja.current?.cerrar()
    dice('Plato borrado', 'resignada')
    reload()
  }

  return (
    <Hoja
      ref={hoja}
      titulo={draft.id ? 'Editar plato' : 'Nuevo plato'}
      onSubmit={save}
      alCerrar={alCerrar}
      falta={falta}
      pie={
        <>
          {draft.id ? <button type="button" className="rojo" onClick={remove}>Borrar</button> : null}
          <button type="button" className="boton quieto" onClick={() => hoja.current?.cerrar()}>Cancelar</button>
          <button className="boton" aria-disabled={busy || subiendo}>{busy ? 'Guardando…' : subiendo ? 'Subiendo foto…' : 'Guardar'}</button>
        </>
      }
    >
      <label className="campo">
        <span>Nombre</span>
        <input ref={nombre} className="input" maxLength={80} autoComplete="off" value={draft.name} onChange={(e) => set('name', e.target.value)} aria-invalid={reclama && !draft.name.trim()} />
      </label>
      <div className="dos">
        <label className="campo">
          <span>Precio <small>(COP)</small></span>
          <input ref={precio} className="input" inputMode="numeric" autoComplete="off" value={draft.price} onChange={(e) => set('price', e.target.value)} onBlur={() => { if (price != null) set('price', formatMoney(price)) }} placeholder="$18.000" aria-invalid={reclama && price == null} />
        </label>
        <label className="campo">
          <span>Orden <small>(menor primero)</small></span>
          <input className="input" type="number" inputMode="numeric" value={draft.sort_order} onChange={(e) => set('sort_order', e.target.value)} />
        </label>
      </div>
      <label className="campo">
        <span>Categoría</span>
        <select className="input" value={draft.category_id} onChange={(e) => set('category_id', e.target.value)}>
          <option value="">Sin categoría</option>
          {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
        </select>
      </label>
      <label className="campo">
        <span>Descripción <small>(opcional)</small></span>
        <textarea className="input" maxLength={300} value={draft.description} onChange={(e) => set('description', e.target.value)} />
      </label>
      <ImageField que="foto" folder="platos" value={draft.image_url} onChange={(v) => set('image_url', v)} busy={subiendo} setBusy={setSubiendo} onError={fallo} vista={<Loza nombre={draft.name} foto={draft.image_url.trim()} />} />
      <div>
        <label className="opcion">Visible hoy<Interruptor checked={draft.is_available} onChange={(e) => set('is_available', e.target.checked)} /></label>
        <label className="opcion">Especial del día<Interruptor checked={draft.is_special} onChange={(e) => set('is_special', e.target.checked)} /></label>
      </div>
    </Hoja>
  )
}

function CategoriesPanel({ categories, reload, confirm, dice }: { categories: Category[]; reload: () => Promise<void>; confirm: Confirm; dice: Dice }) {
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ id: number; name: string; sort: string } | null>(null)

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const sort = Math.max(0, ...categories.map((c) => c.sort_order)) + 1
    const { error } = await supabase.from('categories').insert({ name: name.trim(), sort_order: sort })
    if (error) return dice(`No se pudo crear: ${errorText(error)}`, 'niega')
    dice(`Categoría «${name.trim()}» lista`)
    setName('')
    reload()
  }
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing || !editing.name.trim()) return
    const { error } = await supabase.from('categories').update({ name: editing.name.trim(), sort_order: Number(editing.sort) || 0 }).eq('id', editing.id)
    if (error) return dice(`No se pudo guardar: ${errorText(error)}`, 'niega')
    dice('Categoría guardada')
    setEditing(null)
    reload()
  }
  const remove = async (c: Category) => {
    if (!(await confirm({ title: `¿Borrar la categoría «${c.name}»?`, description: 'Sus platos no se borran: quedan en «Otros».', action: 'Borrar', peligro: true }))) return
    const { error } = await supabase.from('categories').delete().eq('id', c.id)
    if (error) return dice(`No se pudo borrar: ${errorText(error)}`, 'niega')
    dice('Categoría borrada', 'resignada')
    reload()
  }

  return (
    <details className="cats">
      <summary>Categorías<span>{categories.length}<FlechaIcon /></span></summary>
      <div>
        <ul role="list">
          {categories.map((c) =>
            editing?.id === c.id ? (
              <li key={c.id}>
                <form onSubmit={save}>
                  <input className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} aria-label="Nombre de la categoría" maxLength={60} required autoFocus />
                  <input className="input" type="number" inputMode="numeric" value={editing.sort} onChange={(e) => setEditing({ ...editing, sort: e.target.value })} aria-label="Orden" />
                  <button className="boton">Guardar</button>
                  <button type="button" className="boton quieto" onClick={() => setEditing(null)}>Cancelar</button>
                </form>
              </li>
            ) : (
              <li key={c.id}>
                <span>{c.name}</span>
                <button type="button" className="redondo" onClick={() => setEditing({ id: c.id, name: c.name, sort: String(c.sort_order) })} aria-label={`Editar ${c.name}`}><EditIcon className="i" /></button>
                <button type="button" className="redondo" onClick={() => remove(c)} aria-label={`Borrar ${c.name}`}><TrashIcon className="i" /></button>
              </li>
            ),
          )}
        </ul>
        <form className="nueva" onSubmit={add}>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Nueva categoría (ej.: Postres)" aria-label="Nueva categoría" required />
          <button className="boton quieto">Agregar</button>
        </form>
      </div>
    </details>
  )
}
