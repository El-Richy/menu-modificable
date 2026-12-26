import { createClient } from '@supabase/supabase-js'
import { SUPABASE_KEY, SUPABASE_URL } from './conexion'

/** Cliente del panel de administración: guarda la sesión del dueño. El menú público usa menu/datos.ts. */
export const adminClient = () =>
  createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'menu-admin-auth' },
  })

export const IMAGE_BUCKET = 'menu-images'

/** URL pública del menú (la del QR): la raíz del sitio. */
export function publicMenuUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).toString()
}
