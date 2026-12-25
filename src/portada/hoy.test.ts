import { describe, expect, it } from 'vitest'
import type { Dish } from '@/lib/types'
import { buscaImagen, platoGrande, platosDeHoy } from './hoy'

const plato = (id: number, name: string, extra: Partial<Dish> = {}): Dish => ({
  id, name, category_id: 1, description: '', price: 1000 * id, image_url: null, sort_order: id,
  is_available: true, is_special: false, is_example: false, ...extra,
})

describe('platos de la portada', () => {
  it('pone primero el especial y completa con el primero con imagen de cada otra categoría', () => {
    const hoy = platosDeHoy(
      [
        { dishes: [plato(1, 'Sin imagen'), plato(2, 'Tostada', { image_url: 'foto-2' })] },
        { dishes: [plato(3, 'Salmón', { image_url: 'foto-3' }), plato(4, 'Carne', { is_special: true })] },
        { dishes: [plato(5, 'Sopa', { image_url: 'foto-5' }), plato(6, 'Crema', { image_url: 'foto-6' })] },
      ],
      {},
    )
    expect(hoy.map((p) => p.id)).toEqual([4, 2, 5])
    expect(hoy[0]).toMatchObject({ especial: true, src: null, precio: 4000 })
  })

  it('usa el dibujo del negocio, sin fijarse en tildes ni mayúsculas, y si no la foto', () => {
    const hoy = platosDeHoy(
      [{ dishes: [plato(1, 'CREMA DE AHUYAMA ', { image_url: 'foto' })] }, { dishes: [plato(2, 'Jugo', { image_url: 'foto-2' })] }],
      { 'Crema de ahuyama': 'dibujo-sopa' },
    )
    expect(hoy.map((p) => [p.src, p.dibujo])).toEqual([['dibujo-sopa', true], ['foto-2', false]])
  })

  it('no pasa del tope y con la carta vacía no presenta nada', () => {
    const muchas = Array.from({ length: 7 }, (_, i) => ({ dishes: [plato(i + 1, `P${i}`, { image_url: 'f' })] }))
    expect(platosDeHoy(muchas, {})).toHaveLength(4)
    expect(platosDeHoy([], {})).toEqual([])
  })
})

describe('el plato grande de cada categoría', () => {
  const imagen = buscaImagen({ Sopa: 'dibujo' })
  const foto = { image_url: 'foto' }

  it('es el especial; si no hay, el primero dibujado, y si no, el primero con foto', () => {
    const platos = [plato(1, 'Jugo', foto), plato(2, 'Sopa'), plato(3, 'Carne', { ...foto, is_special: true })]
    expect(platoGrande(platos, imagen)?.id).toBe(3)
    expect(platoGrande(platos.slice(0, 2), imagen)?.id).toBe(2)
    expect(platoGrande([plato(4, 'Arroz'), plato(1, 'Jugo', foto)], imagen)?.id).toBe(1)
  })

  it('sin ninguna imagen no hay plato grande', () => {
    expect(platoGrande([plato(1, 'Arroz'), plato(2, 'Jugo', { is_special: true })], imagen)).toBeUndefined()
  })
})
