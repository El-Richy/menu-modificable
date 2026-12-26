// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Dish, Settings } from '@/lib/types'

const plato = (over: Partial<Dish>): Dish => ({
  id: 1, category_id: 1, name: 'Ajiaco', description: '', price: 20000, image_url: null,
  sort_order: 0, is_available: true, is_special: true, is_example: false, ...over,
})
const base = {
  settings: { id: 1, restaurant_name: 'La Prueba', tagline: '', logo_url: null, whatsapp_number: '3000000000', opening_hours: '', notes: '', admin_claimed: true, menu_updated_at: '' } as Settings,
  dishes: [plato({ image_url: 'ajiaco.webp' }), plato({ id: 2, name: 'Limonada', price: 7000, is_special: false })],
}
// El «servidor»: las pruebas cambian lo que devuelve.
const servidor = vi.hoisted(() => ({ datos: {} as Record<string, unknown>, avisar: () => {} }))
vi.mock('@/lib/supabase', () => ({
  publicClient: () => ({
    from: (tabla: string) => {
      const q = {
        select: () => q, eq: () => q, order: () => q, maybeSingle: () => q,
        then: (ok: (r: unknown) => void) => ok({ data: servidor.datos[tabla], error: null }),
      }
      return q
    },
    channel: () => {
      const c = { on: (_e: string, _f: unknown, fn: () => void) => { servidor.avisar = fn; return c }, subscribe: () => c }
      return c
    },
    removeChannel: () => {},
  }),
}))
vi.mock('@/portada/Portada', () => ({ Portada: () => null }))
vi.mock('./Asomado', () => ({ Asomado: () => null }))
vi.mock('./flyToOrder', () => ({ flyToOrder: (_: unknown, land: () => void) => land() }))

const { MenuApp } = await import('./MenuApp')
let root: Root
let caja: HTMLElement

const poner = (dishes: Dish[]) => {
  servidor.datos = { settings: base.settings, categories: [{ id: 1, name: 'Platos', sort_order: 1, is_example: false }], dishes }
}
const abrir = async () => {
  caja = document.body.appendChild(document.createElement('div'))
  root = createRoot(caja)
  await act(async () => root.render(<MenuApp />))
}
const cerrar = async () => {
  await act(async () => root.unmount())
  caja.remove()
}
const boton = (nombre: string) => {
  const b = [...caja.querySelectorAll<HTMLButtonElement>('button')].find((x) => (x.getAttribute('aria-label') ?? x.textContent)?.trim() === nombre)
  if (!b) throw new Error(`No está el botón «${nombre}»`)
  return b
}
const tocar = (nombre: string) => act(async () => boton(nombre).click())
const barra = () => caja.querySelector('.cart-bar.is-visible')?.textContent ?? null

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers()
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
  Element.prototype.scrollTo = () => {}
  localStorage.clear()
  poner(base.dishes)
})
afterEach(async () => {
  await cerrar()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('sin almacenamiento', () => {
  it('el menú abre y deja pedir aunque el navegador bloquee localStorage', async () => {
    const real = Object.getOwnPropertyDescriptor(window, 'localStorage')!
    Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('bloqueado', 'SecurityError') } })
    try {
      await abrir()
      await tocar('Agregar Ajiaco')
      expect(barra()).toMatch(/^1Ver pedido/)
      await tocar(caja.querySelector('.cart-bar button')!.textContent!.trim())
      expect(caja.querySelector('.sheet .line')?.textContent).toContain('Ajiaco')
    } finally {
      Object.defineProperty(window, 'localStorage', real)
    }
  })
})

describe('doble toque', () => {
  it('el segundo toque no quita el plato recién agregado; después, sí se puede quitar', async () => {
    await abrir()
    await tocar('Agregar Ajiaco')
    await act(async () => vi.advanceTimersByTime(140))
    await tocar('Quitar uno de Ajiaco')
    expect(barra()).toMatch(/^1Ver pedido/)
    await act(async () => vi.advanceTimersByTime(500))
    await tocar('Quitar uno de Ajiaco')
    expect(barra()).toBeNull()
  })
})
