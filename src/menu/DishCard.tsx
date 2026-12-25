import { useRef } from 'react'
import { formatMoney } from '@/lib/order'
import type { Dish } from '@/lib/types'
import { MinusIcon, PlusIcon, SparkIcon } from '@/ui/icons'

type Props = { dish: Dish; qty: number; onChange: (delta: number, photo?: HTMLElement | null) => void }

export function DishCard({ dish, qty, onChange }: Props) {
  // Al agregar, el plato salta desde aquí al pedido.
  const media = useRef<HTMLDivElement>(null)
  const add = () => onChange(1, media.current)
  return (
    <div className="dish-card">
      <div ref={media} className={`dish-media ${dish.image_url ? '' : 'dish-media--empty'}`}>
        {dish.image_url ? (
          <img src={dish.image_url} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="dish-media-empty" aria-hidden>{dish.name.slice(0, 1)}</span>
        )}
        {dish.is_special ? (
          <span className="special-tag"><SparkIcon className="size-3.5" /> Especial del día</span>
        ) : null}
      </div>
      <div className="dish-body">
        <h3 className="dish-name">{dish.name}</h3>
        {dish.description ? <p className="dish-desc">{dish.description}</p> : null}
        <div className="dish-foot">
          <span className="dish-price">{formatMoney(dish.price)}</span>
          {qty === 0 ? (
            <button type="button" className="add-btn" onClick={add} aria-label={`Agregar ${dish.name}`}>
              <PlusIcon className="size-4" /> Agregar
            </button>
          ) : (
            <div className="stepper" role="group" aria-label={`Cantidad de ${dish.name}`}>
              <button type="button" onClick={() => onChange(-1)} aria-label={`Quitar uno de ${dish.name}`}>
                <MinusIcon className="size-4" />
              </button>
              <span key={qty} className="stepper-qty pop" aria-live="polite">{qty}</span>
              <button type="button" onClick={add} aria-label={`Agregar otro ${dish.name}`}>
                <PlusIcon className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
