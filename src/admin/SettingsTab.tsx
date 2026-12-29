import { useRef, useState } from 'react'
import { isValidWhatsApp, normalizeWhatsApp, whatsAppHref } from '@/lib/order'
import type { Settings } from '@/lib/types'
import { errorText, supabase } from './client'
import type { Dice } from './cuchara'
import { ImageField } from './ImageField'
import { EnBarra, Titulo } from './Marco'

const campos = (s: Settings) => ({
  restaurant_name: s.restaurant_name,
  tagline: s.tagline,
  logo_url: s.logo_url ?? '',
  whatsapp_number: s.whatsapp_number,
  opening_hours: s.opening_hours,
  notes: s.notes,
})
type Form = ReturnType<typeof campos>

type Props = { settings: Settings; onSaved: (s: Settings) => void; dice: Dice; /** La barra de abajo, si esta pestaña está a la vista. */ barra: HTMLElement | null }

export function SettingsTab({ settings, onSaved, dice, barra }: Props) {
  const [guardado, setGuardado] = useState(() => campos(settings))
  const [form, setForm] = useState(guardado)
  const [busy, setBusy] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const whatsapp = useRef<HTMLInputElement>(null)
  const set = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const sucio = (Object.keys(form) as (keyof Form)[]).some((k) => form[k] !== guardado[k])
  const wa = normalizeWhatsApp(form.whatsapp_number)
  const waOk = !form.whatsapp_number.trim() || isValidWhatsApp(form.whatsapp_number)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || subiendo) return
    if (!sucio) return dice('No hay cambios por guardar.', 'resignada')
    if (!waOk) {
      whatsapp.current?.focus()
      return dice('Revisa el número de WhatsApp', 'niega')
    }
    setBusy(true)
    const row = {
      restaurant_name: form.restaurant_name.trim() || 'Mi Restaurante',
      tagline: form.tagline.trim(),
      logo_url: form.logo_url.trim() || null,
      whatsapp_number: wa,
      opening_hours: form.opening_hours.trim(),
      notes: form.notes.trim(),
    }
    const { data, error } = await supabase.from('settings').update(row).eq('id', 1).select().single()
    setBusy(false)
    if (error) return dice(`No se pudo guardar: ${errorText(error)}`, 'niega')
    const quedo = campos(data as Settings)
    setGuardado(quedo)
    // Lo que se haya escrito mientras guardaba no se pierde.
    setForm((ahora) => (ahora === form ? quedo : ahora))
    onSaved(data as Settings)
    dice('Ajustes guardados')
  }

  const opcional = <small>(opcional)</small>
  return (
    <div className="lados derecha">
      <section className="tarjeta azul previa" aria-label="Vista previa">
        {form.logo_url.trim() ? <img key={form.logo_url} src={form.logo_url.trim()} alt="Logo" /> : null}
        <p>Así te ven los clientes</p>
        <strong>{form.restaurant_name.trim() || 'Tu restaurante'}</strong>
        {form.tagline.trim() ? <p>{form.tagline}</p> : null}
        {form.opening_hours.trim() ? <p>{form.opening_hours}</p> : null}
        {form.notes.trim() ? <p>{form.notes}</p> : null}
      </section>
      <form className="campos" id="ajustes" onSubmit={save} noValidate>
        <Titulo>Tu restaurante</Titulo>
        <label className="campo">
          <span>Nombre</span>
          <input className="input" maxLength={60} value={form.restaurant_name} onChange={(e) => set('restaurant_name', e.target.value)} />
        </label>
        <label className="campo">
          <span>Frase corta {opcional}</span>
          <input className="input" maxLength={120} value={form.tagline} onChange={(e) => set('tagline', e.target.value)} placeholder="Comida casera hecha con cariño" />
        </label>
        <div>
          <label className="campo">
            <span>WhatsApp para pedidos</span>
            <input ref={whatsapp} className="input" type="tel" inputMode="tel" autoComplete="off" value={form.whatsapp_number} onChange={(e) => set('whatsapp_number', e.target.value)} placeholder="300 123 4567" aria-invalid={!waOk} aria-describedby="nota-wa" />
          </label>
          <p className={`nota ${waOk ? '' : 'mal'}`} id="nota-wa">
            {!form.whatsapp_number.trim() ? 'Sin número, los clientes no pueden enviar pedidos.' : waOk ? `Se guardará como +${wa}` : 'Número inválido. Usa el celular con o sin +57.'}
          </p>
          {isValidWhatsApp(form.whatsapp_number) ? (
            <a className="boton quieto" href={whatsAppHref(wa, 'Prueba del menú digital')} target="_blank" rel="noopener noreferrer">Probar WhatsApp</a>
          ) : null}
        </div>
        <label className="campo">
          <span>Horario {opcional}</span>
          <textarea className="input" maxLength={200} value={form.opening_hours} onChange={(e) => set('opening_hours', e.target.value)} placeholder="Lun a sáb · 11:30 a.m. – 3:30 p.m." />
        </label>
        <label className="campo">
          <span>Aviso para los clientes {opcional}</span>
          <textarea className="input" maxLength={300} value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Ej.: Hoy hay domicilios gratis en el barrio." />
        </label>
        <ImageField que="logo" folder="logo" value={form.logo_url} onChange={(v) => set('logo_url', v)} busy={subiendo} setBusy={setSubiendo} onError={(t) => dice(t, 'niega')} />
      </form>
      <EnBarra barra={barra}>
        <p>{subiendo ? 'Subiendo logo…' : sucio ? 'Falta guardar' : 'Sin cambios'}</p>
        <button type="submit" form="ajustes" className="boton" aria-disabled={!sucio || busy || subiendo}>{busy ? 'Guardando…' : 'Guardar ajustes'}</button>
      </EnBarra>
    </div>
  )
}
