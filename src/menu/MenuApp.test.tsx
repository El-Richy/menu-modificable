// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Dish, Settings } from '@/lib/types'
import type { Menu } from './datos'

const plato = (over: Partial<Dish>): Dish => ({
  id: 1, category_id: 1, name: 'Ajiaco', description: '', price: 20000, image_url: null,
  sort_order: 0, is_available: true, is_special: true, is_example: false, ...over,
})
const base = {
  settings: { id: 1, restaurant_name: 'La Prueba', tagline: '', logo_url: null, whatsapp_number: '3000000000', opening_hours: '', notes: '', admin_claimed: true, menu_updated_at: '' } as Settings,
  dishes: [plato({ image_url: 'ajiaco.webp' }), plato({ id: 2, name: 'Limonada', price: 7000, is_special: false })],
}
// El «servidor»: las pruebas cambian lo que devuelve y avisan como el canal en vivo.
const servidor = vi.hoisted(() => ({ datos: {} as Menu, caido: false, avisar: () => {} }))
vi.mock('./datos', () => ({
  leerMenu: async () => {
    if (servidor.caido) throw new Error('sin red')
    return servidor.datos
  },
  escucharMenu: (avisar: () => void) => { servidor.avisar = avisar; return () => {} },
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
const cambiarMenu = async (dishes: Dish[]) => {
  poner(dishes)
  await act(async () => { servidor.avisar(); await vi.advanceTimersByTimeAsync(300) })
}
const boton = (nombre: string) => {
  const b = [...caja.querySelectorAll<HTMLButtonElement>('button')].find((x) => (x.getAttribute('aria-label') ?? x.textContent)?.trim() === nombre)
  if (!b) throw new Error(`No está el botón «${nombre}»`)
  return b
}
const tocar = (nombre: string) => act(async () => boton(nombre).click())
const barra = () => caja.querySelector('.cart-bar.is-visible')?.textContent ?? null
const cambios = () => [...caja.querySelectorAll('.cambios li')].map((x) => x.textContent)

beforeEach(() => {
  servidor.caido = false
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

describe('el menú cambia con el pedido armado', () => {
  it('dice qué plato se agotó y no lo devuelve si vuelve a haber', async () => {
    await abrir()
    await tocar('Agregar Ajiaco')
    await tocar('Agregar Limonada')
    await cambiarMenu([base.dishes[1]])
    expect(cambios()).toEqual(['Quitamos Ajiaco: ya no hay.'])
    expect(barra()).toMatch(/^1Ver pedido/)
    await cambiarMenu(base.dishes)
    expect(barra()).toMatch(/^1Ver pedido/)
    expect(cambios()).toHaveLength(1)
    await tocar('Entendido')
    expect(cambios()).toEqual([])
  })

  it('si se agota lo único que había, el aviso queda aunque la hoja se cierre', async () => {
    await abrir()
    await tocar('Agregar Ajiaco')
    await act(async () => caja.querySelector<HTMLButtonElement>('.cart-bar button')!.click())
    await cambiarMenu([base.dishes[1]])
    expect(caja.querySelector('.sheet-root.is-open')).toBeNull()
    expect(caja.querySelectorAll('.cambios-flota li')).toHaveLength(1)
  })

  it('avisa el precio nuevo en la hoja y al volver a abrir la página', async () => {
    await abrir()
    await tocar('Agregar Limonada')
    const nuevo = [base.dishes[0], { ...base.dishes[1], price: 8000 }]
    const guardado = localStorage.getItem('menu-carrito')!
    await cambiarMenu(nuevo)
    await act(async () => caja.querySelector<HTMLButtonElement>('.cart-bar button')!.click())
    expect(caja.querySelector('.sheet-foot .cambios li')?.textContent).toBe('Limonada: ahora vale $8.000 (antes $7.000).')
    await cerrar()
    localStorage.setItem('menu-carrito', guardado)
    await abrir()
    expect(cambios()).toEqual(['Limonada: ahora vale $8.000 (antes $7.000).'])
  })
})

describe('sin señal', () => {
  it('lo dice, y carga solo cuando vuelve', async () => {
    servidor.caido = true
    await abrir()
    expect(caja.textContent).toContain('No pudimos cargar el menú')
    expect(document.title).toBe('Menú del día')
    expect(caja.textContent).not.toContain('Mi Restaurante')
    servidor.caido = false
    await act(async () => { window.dispatchEvent(new Event('online')) })
    expect(caja.textContent).toContain('Ajiaco')
    expect(document.title).toBe('La Prueba · Menú del día')
  })
})

describe('comer aquí', () => {
  it('no deja enviar sin la mesa; para recoger, sí', async () => {
    await abrir()
    await tocar('Agregar Ajiaco')
    await act(async () => caja.querySelector<HTMLButtonElement>('.cart-bar button')!.click())
    expect(caja.querySelector('a.enviar')).toBeNull()
    await tocar('Enviar pedido por WhatsApp')
    const mesa = caja.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!
    expect(caja.querySelector('[role=alert]')?.textContent).toMatch(/número de tu mesa/)
    expect(mesa.getAttribute('aria-invalid')).toBe('true')
    expect(document.activeElement).toBe(mesa)
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(mesa, '7')
      mesa.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(caja.querySelector('[role=alert]')).toBeNull()
    expect(new URL(caja.querySelector<HTMLAnchorElement>('a.enviar')!.href).searchParams.get('text')).toMatch(/Para comer aquí · Mesa 7$/)
    await act(async () => caja.querySelector<HTMLInputElement>('input[value=recoger]')!.click())
    expect(new URL(caja.querySelector<HTMLAnchorElement>('a.enviar')!.href).searchParams.get('text')).toMatch(/Para recoger$/)
  })
})
