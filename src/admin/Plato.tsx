import { useState, type InputHTMLAttributes } from 'react'
import type { Dish } from '@/lib/types'
import { PORTADA } from '@/portada/config'
import { buscaImagen } from '@/portada/hoy'

const delMenu = buscaImagen(PORTADA.dibujos)

/** El plato servido: su foto; si no tiene, el dibujo que ven los clientes, y si no, la inicial. */
export function Loza({ nombre, foto }: { nombre: string; foto: string | null }) {
  const [rota, setRota] = useState<string>()
  const dibujo = foto ? null : delMenu({ name: nombre, image_url: null } as Dish).src
  const src = foto || dibujo
  if (!src || src === rota) return <span className="loza" aria-hidden="true">{[...nombre.trim()][0] ?? '?'}</span>
  return (
    <span className={`loza ${dibujo ? 'dibujo' : ''}`}>
      <img src={src} alt="" loading="lazy" onError={() => setRota(src)} />
    </span>
  )
}

export const Interruptor = (props: InputHTMLAttributes<HTMLInputElement>) => (
  <span className="sw"><input type="checkbox" role="switch" {...props} /><i /></span>
)

export const Especial = () => <span className="especial">Especial</span>

export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
