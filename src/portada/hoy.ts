import type { Dish } from '@/lib/types'

export type PlatoPortada = { id: number; nombre: string; precio: number; especial: boolean; src: string | null; dibujo: boolean }

const clave = (nombre: string) => nombre.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()

/**
 * Los platos que presenta el personaje: primero los especiales del día y, si faltan, el primero con
 * imagen de cada una de las demás categorías, para que haya variedad.
 */
export function platosDeHoy(secciones: { dishes: Dish[] }[], dibujos: Record<string, string>, tope = 4): PlatoPortada[] {
  const porNombre = new Map(Object.entries(dibujos).map(([n, src]) => [clave(n), src]))
  const vestir = (d: Dish): PlatoPortada => {
    const dibujo = porNombre.get(clave(d.name))
    return { id: d.id, nombre: d.name, precio: d.price, especial: d.is_special, src: dibujo ?? (d.image_url || null), dibujo: dibujo !== undefined }
  }
  const especiales = secciones.flatMap((s) => s.dishes.filter((d) => d.is_special).map(vestir))
  const otros = secciones
    .filter((s) => !s.dishes.some((d) => d.is_special))
    .flatMap((s) => s.dishes.map(vestir).find((p) => p.src) ?? [])
  return [...especiales, ...otros].slice(0, tope)
}
