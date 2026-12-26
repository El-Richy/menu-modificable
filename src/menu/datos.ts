// Lo que el menú público necesita de Supabase: leer tres tablas y enterarse de los cambios. Usa solo
// esas dos piezas; el cliente completo (con sesión y archivos) es para el panel y pesa el doble.
import { PostgrestClient } from '@supabase/postgrest-js'
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/conexion'
import type { Category, Dish, Settings } from '@/lib/types'

export type Menu = { settings: Settings | null; categories: Category[]; dishes: Dish[] }

const LIMITE_MS = 8000
const ESPERA_MS = 1000

const rest = new PostgrestClient(`${SUPABASE_URL}/rest/v1`, {
  headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
})

async function leerUnaVez(): Promise<Menu> {
  // Con una red que no contesta, mejor decirlo y ofrecer reintentar que esperar para siempre.
  const corte = new AbortController()
  const reloj = setTimeout(() => corte.abort(), LIMITE_MS)
  try {
    const [s, c, d] = await Promise.all([
      rest.from('settings').select('*').eq('id', 1).abortSignal(corte.signal).retry(false).maybeSingle(),
      rest.from('categories').select('id,name,sort_order,is_example').order('sort_order').abortSignal(corte.signal).retry(false),
      rest.from('dishes').select('*').eq('is_available', true).order('sort_order').abortSignal(corte.signal).retry(false),
    ])
    const error = s.error ?? c.error ?? d.error
    if (error) throw error
    return { settings: s.data as Settings | null, categories: c.data as Category[], dishes: d.data as Dish[] }
  } finally {
    clearTimeout(reloj)
  }
}

/** El menú de ahora. Si falla enseguida, lo intenta una vez más: en el celular la señal va y viene. */
export async function leerMenu(): Promise<Menu> {
  const inicio = Date.now()
  try {
    return await leerUnaVez()
  } catch (e) {
    if (Date.now() - inicio >= LIMITE_MS) throw e
    await new Promise((ok) => setTimeout(ok, ESPERA_MS))
    return leerUnaVez()
  }
}

/** Avisa cuando el dueño cambia algo. Devuelve cómo dejar de escuchar. */
export function escucharMenu(avisar: () => void): () => void {
  let cerrar = () => {}
  let fuera = false
  // Se baja aparte, cuando el menú ya se ve. Si no llega, el menú se relee al volver a la pestaña.
  import('@supabase/realtime-js').then(({ RealtimeClient }) => {
    if (fuera) return
    const vivo = new RealtimeClient(`${SUPABASE_URL.replace(/^http/, 'ws')}/realtime/v1`, {
      params: { apikey: SUPABASE_KEY },
      accessToken: async () => SUPABASE_KEY,
    })
    vivo.channel('menu-en-vivo').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'settings' }, avisar).subscribe()
    cerrar = () => void vivo.disconnect()
  }).catch(() => {})
  return () => {
    fuera = true
    cerrar()
  }
}
