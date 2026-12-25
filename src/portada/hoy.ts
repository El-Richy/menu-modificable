import type { Dish } from '@/lib/types'

export type PlatoPortada = { id: number; nombre: string; precio: number; especial: boolean; src: string | null; dibujo: boolean }

const clave = (nombre: string) => nombre.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()

/** El dibujo del negocio para este plato o, si no hay, su foto. */
export function buscaImagen(dibujos: Record<string, string>) {
  const porNombre = new Map(Object.entries(dibujos).map(([n, src]) => [clave(n), src]))
  return (d: Dish) => {
    const dibujo = porNombre.get(clave(d.name))
    return { src: dibujo ?? (d.image_url || null), dibujo: dibujo !== undefined }
  }
}

/** El plato que abre su categoría en grande: el especial; si no, el primero dibujado o con foto. */
export function platoGrande(platos: Dish[], imagen: ReturnType<typeof buscaImagen>): Dish | undefined {
  const conImagen = (d: Dish) => imagen(d).src !== null
  return platos.find((d) => d.is_special && conImagen(d)) ?? platos.find((d) => imagen(d).dibujo) ?? platos.find(conImagen)
}

/**
 * Los platos que presenta el personaje: primero los especiales del día y, si faltan, el primero con
 * imagen de cada una de las demás categorías, para que haya variedad.
 */
export function platosDeHoy(secciones: { dishes: Dish[] }[], dibujos: Record<string, string>, tope = 4): PlatoPortada[] {
  const imagen = buscaImagen(dibujos)
  const vestir = (d: Dish): PlatoPortada => ({ id: d.id, nombre: d.name, precio: d.price, especial: d.is_special, ...imagen(d) })
  const especiales = secciones.flatMap((s) => s.dishes.filter((d) => d.is_special).map(vestir))
  const otros = secciones
    .filter((s) => !s.dishes.some((d) => d.is_special))
    .flatMap((s) => s.dishes.map(vestir).find((p) => p.src) ?? [])
  return [...especiales, ...otros].slice(0, tope)
}
