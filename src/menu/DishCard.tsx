import { useRef, useState } from 'react'
import { formatMoney } from '@/lib/order'
import type { Dish } from '@/lib/types'
import { MinusIcon, PlusIcon } from '@/ui/icons'

// Con el primero, «Agregar» se vuelve «− 1 +» y el «−» queda bajo el dedo: el segundo toque de un
// doble toque lo quitaría. Por eso el «−» no cuenta durante un instante.
const DOBLE_TOQUE_MS = 500

type Props = {
  dish: Dish
  /** El dibujo del negocio o la foto. */
  src: string | null
  dibujo: boolean
  /** Los platos llegan rodando; un vaso, no. */
  rueda: boolean
  /** El que abre la categoría: en grande, en una tarjeta del color del negocio. */
  grande?: boolean
  qty: number
  onChange: (delta: number, photo?: HTMLElement | null) => void
}

export function DishCard({ dish, src, dibujo, rueda, grande, qty, onChange }: Props) {
  // Al agregar, el plato salta desde aquí al pedido.
  const puesto = useRef<HTMLDivElement>(null)
  const primero = useRef(-Infinity)
  // Una foto que ya no existe deja la inicial, como si el plato no tuviera.
  const [rota, setRota] = useState<string | null>(null)
  const foto = src === rota ? null : src
  const add = () => {
    if (qty === 0) primero.current = performance.now()
    onChange(1, puesto.current)
  }
  const remove = () => {
    if (performance.now() - primero.current >= DOBLE_TOQUE_MS) onChange(-1)
  }
  return (
    <article className={`plato ${grande ? 'grande' : 'fila'}`}>
      <div className="txt">
        {dish.is_special ? <span className="especial">Especial de hoy</span> : null}
        <h3>{dish.name}</h3>
        {dish.description ? <p>{dish.description}</p> : null}
        <span className="vale">{formatMoney(dish.price)}</span>
      </div>
      <div ref={puesto} className="puesto">
        <div className={`${dibujo ? 'dibujo' : 'loza'} ${rueda ? 'rueda' : 'llega'}`}>
          {foto ? (
            <img src={foto} onError={() => setRota(foto)} alt="" loading="lazy" decoding="async" draggable={false} data-libre={dibujo ? '' : undefined} />
          ) : (
            <span className="dish-media-empty" aria-hidden>{dish.name.slice(0, 1)}</span>
          )}
        </div>
      </div>
      {qty === 0 ? (
        <button type="button" className="mas" onClick={add} aria-label={`Agregar ${dish.name}`}>
          {grande ? 'Agregar' : <PlusIcon />}
        </button>
      ) : (
        <div className="mas pasos" role="group" aria-label={`Cantidad de ${dish.name}`}>
          <button type="button" onClick={remove} aria-label={`Quitar uno de ${dish.name}`}><MinusIcon /></button>
          <span key={qty} className="pop" aria-live="polite">{qty}</span>
          <button type="button" onClick={add} aria-label={`Agregar otro ${dish.name}`}><PlusIcon /></button>
        </div>
      )}
    </article>
  )
}
