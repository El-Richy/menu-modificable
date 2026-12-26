// Llave pública (publishable): es segura en el navegador porque la base de datos está
// protegida con RLS. Nunca pongas aquí la llave service_role / secret.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://jdjjmwnoufccuklgwnsq.supabase.co'
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_f1C5S7nCAuQZF8r7CCI8Cw_r_jlwmCF'
