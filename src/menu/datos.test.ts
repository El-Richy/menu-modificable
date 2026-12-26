import { afterEach, beforeEach, expect, it, vi } from 'vitest'

// Cada tabla responde lo que diga el caso; las peticiones quedan anotadas. Va antes de importar: el
// cliente se queda con el fetch que haya al crearse.
let pedidas: string[]
let red: (url: string | URL, init?: RequestInit) => Promise<Response>
vi.stubGlobal('fetch', (url: string | URL, init?: RequestInit) => red(url, init))
const { leerMenu } = await import('./datos')
const responder = (caso: (tabla: string, señal: AbortSignal | undefined) => Promise<Response>) => {
  pedidas = []
  red = (url, init) => {
    const tabla = new URL(String(url)).pathname.split('/').pop()!
    pedidas.push(tabla)
    return caso(tabla, init?.signal ?? undefined)
  }
}
const json = (x: unknown) => new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json' } })
const bien = async (tabla: string) => json(tabla === 'settings' ? [{ id: 1, restaurant_name: 'La Prueba' }] : [{ id: 7 }])

beforeEach(() => vi.useFakeTimers())
afterEach(() => { vi.useRealTimers() })

it('lee las tres tablas con la llave pública', async () => {
  let llave: string | null = null
  responder(bien)
  const sigue = red
  red = (u, i) => { llave = new Headers(i?.headers).get('apikey'); return sigue(u, i) }
  const m = await leerMenu()
  expect(m.settings?.restaurant_name).toBe('La Prueba')
  expect(m.dishes).toHaveLength(1)
  expect(pedidas.sort()).toEqual(['categories', 'dishes', 'settings'])
  expect(llave).toMatch(/^sb_publishable_/)
})

it('si falla una vez, lo intenta de nuevo; si vuelve a fallar, lo dice', async () => {
  let fallas = 0
  responder(async (t) => { if (fallas++ < 3) throw new TypeError('sin red'); return bien(t) })
  const uno = leerMenu()
  await vi.advanceTimersByTimeAsync(1100)
  expect((await uno).dishes).toHaveLength(1)
  responder(async () => { throw new TypeError('sin red') })
  const dos = expect(leerMenu()).rejects.toBeTruthy()
  await vi.advanceTimersByTimeAsync(1100)
  await dos
})

it('con una red que no contesta, se rinde a los 8 segundos', async () => {
  responder((_t, señal) => new Promise((_, no) => señal?.addEventListener('abort', () => no(new DOMException('corte', 'AbortError')))))
  const r = expect(leerMenu()).rejects.toBeTruthy()
  await vi.advanceTimersByTimeAsync(8100)
  await r
  expect(pedidas).toHaveLength(3)
})
