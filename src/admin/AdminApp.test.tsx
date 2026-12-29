// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Category, Dish, Settings } from '@/lib/types'

const plato = (over: Partial<Dish>): Dish => ({
  id: 1, category_id: 1, name: 'Ajiaco', description: '', price: 20000, image_url: null,
  sort_order: 0, is_available: true, is_special: false, is_example: false, ...over,
})
type Cambio = { tabla: string; que: string; fila?: unknown; filtro: Record<string, unknown> }
// Un Supabase de mentira: guarda lo que el panel pide cambiar y puede fallar.
const servidor = vi.hoisted(() => ({
  tablas: {} as Record<string, unknown[]>, cambios: [] as unknown[], error: null as { message: string } | null, sesion: null as unknown,
}))
vi.mock('./client', () => {
  const consulta = (tabla: string) => {
    const c = { tabla, que: 'select', filtro: {} as Record<string, unknown>, fila: undefined as unknown }
    let una = false
    const q: Record<string, unknown> = {
      select: () => q, order: () => q, single: () => { una = true; return q }, maybeSingle: () => { una = true; return q },
      eq: (k: string, v: unknown) => { c.filtro[k] = v; return q },
      insert: (fila: unknown) => { c.que = 'insert'; c.fila = fila; return q },
      update: (fila: unknown) => { c.que = 'update'; c.fila = fila; return q },
      delete: () => { c.que = 'delete'; return q },
      then: (ok: (r: unknown) => unknown) => {
        if (c.que !== 'select') {
          servidor.cambios.push(c)
          if (servidor.error) return Promise.resolve({ data: null, error: servidor.error }).then(ok)
        }
        const filas = servidor.tablas[tabla]
        return Promise.resolve({ data: una ? { ...(filas[0] as object), ...(c.fila as object) } : filas, error: null }).then(ok)
      },
    }
    return q
  }
  return {
    errorText: (e: { message: string }) => e.message,
    uploadImage: async () => 'https://fotos/nueva.jpg',
    supabase: {
      from: consulta,
      auth: {
        getSession: async () => ({ data: { session: servidor.sesion } }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
        signInWithPassword: async () => ({ error: { message: 'Invalid login credentials' } }),
        signOut: async () => {},
      },
    },
  }
})
vi.mock('./cuchara', () => ({ montarCuchara: () => ({ hacer() {}, parar() {} }) }))
vi.mock('qrcode', () => ({ default: { toDataURL: async () => 'data:image/png;base64,QR' } }))

const { AdminApp } = await import('./AdminApp')
let root: Root
let caja: HTMLElement
const cambios = () => servidor.cambios as Cambio[]
const todo = <T extends HTMLElement>(s: string) => [...caja.querySelectorAll<T>(s)].filter((e) => !e.closest('[hidden]'))
const boton = (texto: string) => {
  const b = todo<HTMLButtonElement>('button').filter((x) => (x.getAttribute('aria-label') ?? x.textContent)?.trim() === texto).at(-1)
  if (!b) throw new Error(`No está el botón «${texto}»`)
  return b
}
const pasa = (ms = 0) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })
const tocar = async (texto: string) => { await act(async () => boton(texto).click()); await pasa(400) }
const escribir = (campo: Element, valor: string) => act(async () => {
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), 'value')!.set!.call(campo, valor)
  campo.dispatchEvent(new Event('input', { bubbles: true }))
})
const campo = (rotulo: string) => {
  const l = todo<HTMLLabelElement>('label.campo').find((x) => x.querySelector('span')!.textContent!.startsWith(rotulo))
  return l!.querySelector('input, textarea, select')!
}
const dice = () => caja.querySelector('.barra.habla .dice')?.textContent
const barra = () => caja.querySelector('.barra-dentro p')?.textContent
const abrir = async () => {
  caja = document.body.appendChild(document.createElement('div'))
  root = createRoot(caja)
  await act(async () => root.render(<AdminApp />))
  await pasa()
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  vi.useFakeTimers()
  window.scrollTo = () => {}
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')) }
  servidor.cambios = []
  servidor.error = null
  servidor.sesion = { user: { id: 'u1', email: 'a@b.co' } }
  servidor.tablas = {
    admins: [{ user_id: 'u1' }],
    settings: [{ id: 1, restaurant_name: 'La Prueba', tagline: '', logo_url: null, whatsapp_number: '', opening_hours: '', notes: '', admin_claimed: true, menu_updated_at: '' } satisfies Settings],
    categories: [{ id: 1, name: 'Platos', sort_order: 1, is_example: false } satisfies Category],
    dishes: [plato({}), plato({ id: 2, name: 'Limonada', price: 7000, is_available: false })],
  }
  await abrir()
})
afterEach(async () => {
  await act(async () => root.unmount())
  caja.remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Hoy', () => {
  const interruptor = () => todo<HTMLInputElement>('input[role=switch]')[1]
  it('prende un plato y lo guarda', async () => {
    await act(async () => interruptor().click())
    expect(cambios()).toMatchObject([{ tabla: 'dishes', que: 'update', fila: { is_available: true }, filtro: { id: 2 } }])
    expect(barra()).toBe('2 de 2 hoy')
  })
  it('si no se guarda, lo devuelve y lo dice', async () => {
    servidor.error = { message: 'sin red' }
    await act(async () => interruptor().click())
    await pasa()
    expect(interruptor().checked).toBe(false)
    expect(dice()).toBe('No se guardó el cambio: sin red')
  })
  it('el nuevo día pregunta con teclado y solo apaga si se acepta', async () => {
    await tocar('Desliza para empezar un nuevo día')
    await tocar('Cancelar')
    expect(cambios()).toEqual([])
    await tocar('Desliza para empezar un nuevo día')
    await tocar('Empezar')
    expect(cambios()).toMatchObject([{ que: 'update', fila: { is_available: false, is_special: false }, filtro: { is_available: true } }])
  })
  it('agrega un especial visible de una vez', async () => {
    await tocar('Especial')
    await tocar('Agregar al menú de hoy')
    expect(caja.querySelector('.falta')!.textContent).toBe('Escribe el nombre y el precio')
    await escribir(campo('Nombre'), 'Sancocho')
    await escribir(campo('Precio'), '$18.000')
    await tocar('Agregar al menú de hoy')
    expect(cambios()).toMatchObject([{ que: 'insert', fila: { name: 'Sancocho', price: 18000, category_id: null, is_available: true, is_special: true } }])
    expect(caja.querySelector('dialog')).toBeNull()
  })
})

describe('Platos', () => {
  const abrirPlato = async () => {
    await tocar('Platos')
    await act(async () => todo<HTMLButtonElement>('button.plato')[0].click())
  }
  it('si no se guarda, la hoja queda abierta con lo escrito', async () => {
    servidor.error = { message: 'sin red' }
    await abrirPlato()
    await escribir(campo('Nombre'), 'Ajiaco santafereño')
    await tocar('Guardar')
    expect(caja.querySelector('.falta')!.textContent).toBe('No se pudo guardar: sin red')
    expect((campo('Nombre') as HTMLInputElement).value).toBe('Ajiaco santafereño')
    servidor.error = null
    await tocar('Guardar')
    expect(cambios().at(-1)).toMatchObject({ que: 'update', fila: { name: 'Ajiaco santafereño', price: 20000, category_id: 1 }, filtro: { id: 1 } })
    expect(caja.querySelector('dialog')).toBeNull()
  })
  it('subir la foto no borra lo que se escribe mientras tanto', async () => {
    await abrirPlato()
    const archivo = caja.querySelector<HTMLInputElement>('dialog input[type=file]')!
    Object.defineProperty(archivo, 'files', { value: [new File(['x'], 'a.jpg')] })
    await act(async () => {
      archivo.dispatchEvent(new Event('change', { bubbles: true }))
      const n = campo('Nombre')
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(n, 'Otro')
      n.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await pasa()
    expect((campo('Nombre') as HTMLInputElement).value).toBe('Otro')
    expect(caja.querySelector<HTMLInputElement>('[aria-label="Enlace de la foto"]')!.value).toBe('https://fotos/nueva.jpg')
  })
  it('borrar pide confirmación', async () => {
    await abrirPlato()
    await tocar('Borrar')
    expect(cambios()).toEqual([])
    await tocar('Borrar')
    expect(cambios()).toMatchObject([{ tabla: 'dishes', que: 'delete', filtro: { id: 1 } }])
  })
})

it('Ajustes: avisa lo que falta guardar y no lo pierde al cambiar de pestaña', async () => {
  await tocar('Ajustes')
  expect(barra()).toBe('Sin cambios')
  await escribir(campo('WhatsApp'), '300 123 4567')
  await tocar('QR')
  await tocar('Ajustes')
  expect(barra()).toBe('Falta guardar')
  await act(async () => caja.querySelector<HTMLFormElement>('#ajustes')!.requestSubmit())
  await pasa()
  expect(cambios()).toMatchObject([{ tabla: 'settings', que: 'update', fila: { whatsapp_number: '573001234567', restaurant_name: 'La Prueba' }, filtro: { id: 1 } }])
  expect(barra()).toBe('Sin cambios')
})

it('QR: la descarga lleva la imagen y el nombre del negocio', async () => {
  await tocar('QR')
  const a = todo<HTMLAnchorElement>('a[download]')[0]
  expect([a.download, a.getAttribute('href')]).toEqual(['qr-la-prueba.png', 'data:image/png;base64,QR'])
})

it('Entrada: dice cuando la contraseña no es', async () => {
  await act(async () => root.unmount())
  caja.remove()
  servidor.sesion = null
  await abrir()
  await escribir(campo('Correo'), 'a@b.co')
  await escribir(campo('Contraseña'), 'incorrecta')
  await act(async () => caja.querySelector('form')!.requestSubmit())
  expect(caja.querySelector('[role=alert]')!.textContent).toContain('Correo o contraseña incorrectos.')
})
