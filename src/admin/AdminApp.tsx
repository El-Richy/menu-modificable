import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Category, Dish, Settings } from '@/lib/types'
import { publicMenuUrl } from '@/lib/supabase'
import { ESTILO_NEGOCIO, FONDO } from '@/portada/colores'
import { errorText, supabase } from './client'
import type { Aviso, Dice } from './cuchara'
import { Pregunta, type Confirm, type ConfirmText } from './Hoja'
import { Login } from './Login'
import { Barra, Cargando, EnBarra, Puerta, Tapia } from './Marco'
import { TodayTab } from './TodayTab'
import { DishesTab } from './DishesTab'
import { SettingsTab } from './SettingsTab'
import { QrTab } from './QrTab'

type Role = 'checking' | 'admin' | 'can-claim' | 'denied'
const TABS = { hoy: 'Hoy', platos: 'Platos', ajustes: 'Ajustes', qr: 'QR' }
type Tab = keyof typeof TABS

export function AdminApp() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [role, setRole] = useState<Role>('checking')
  const [tab, setTab] = useState<Tab>('hoy')
  // undefined: aún no llegan. null: no se pudieron leer.
  const [settings, setSettings] = useState<Settings | null | undefined>(undefined)
  const [menu, setMenu] = useState<'cargando' | 'listo' | 'error'>('cargando')
  const [categories, setCategories] = useState<Category[]>([])
  const [dishes, setDishes] = useState<Dish[]>([])
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [pregunta, setPregunta] = useState<{ n: number; texto: ConfirmText; responder: (si: boolean) => void } | null>(null)
  const [barra, setBarra] = useState<HTMLElement | null>(null)
  const [reclamando, setReclamando] = useState(false)
  const [fallo, setFallo] = useState('')
  const papel = useRef<HTMLElement>(null)

  const dice = useCallback<Dice>((texto, gesto = 'feliz') => setAviso({ texto, gesto }), [])
  const confirm = useCallback<Confirm>((texto) => new Promise((responder) => setPregunta((p) => ({ n: (p?.n ?? 0) + 1, texto, responder }))), [])

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', FONDO)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  const loadSettings = useCallback(async () => {
    const { data } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle()
    setSettings((antes) => (data as Settings | null) ?? antes ?? null)
    return data as Settings | null
  }, [])

  const loadMenu = useCallback(async () => {
    const [c, d] = await Promise.all([
      supabase.from('categories').select('id,name,sort_order,is_example').order('sort_order').order('id'),
      supabase.from('dishes').select('*').order('sort_order').order('id'),
    ])
    if (c.error || d.error) {
      dice(`No se pudo cargar el menú: ${errorText(c.error ?? d.error)}`, 'niega')
      setMenu((antes) => (antes === 'listo' ? antes : 'error'))
      return
    }
    setCategories(c.data as Category[])
    setDishes(d.data as Dish[])
    setMenu('listo')
  }, [dice])

  // ¿Esta cuenta es administradora?
  useEffect(() => {
    if (!session) {
      setRole('checking')
      setAviso(null)
      loadSettings()
      return
    }
    let cancelled = false
    ;(async () => {
      const [{ data: row }, s] = await Promise.all([
        supabase.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle(),
        loadSettings(),
      ])
      if (cancelled) return
      if (row) {
        setRole('admin')
        loadMenu()
      } else setRole(s && !s.admin_claimed ? 'can-claim' : 'denied')
    })()
    return () => {
      cancelled = true
    }
  }, [session, loadSettings, loadMenu])

  const claim = async () => {
    if (!session || reclamando) return
    setReclamando(true)
    setFallo('')
    const { error } = await supabase.from('admins').insert({ user_id: session.user.id })
    setReclamando(false)
    if (error) {
      setFallo(`No se pudo reclamar la administración: ${errorText(error)}`)
      setRole('denied')
      return
    }
    dice('¡Listo! Ahora eres el administrador.')
    setRole('admin')
    loadSettings()
    loadMenu()
  }

  const signOut = () => {
    setFallo('')
    supabase.auth.signOut()
  }

  // Al cambiar de pestaña con la página abajo, se vuelve al comienzo de la hoja.
  useLayoutEffect(() => {
    if (!papel.current) return
    const y = papel.current.getBoundingClientRect().top + window.scrollY
    if (window.scrollY > y) window.scrollTo(0, y)
  }, [tab])

  const nombre = settings === undefined ? '' : settings?.restaurant_name || 'Mi Restaurante'

  let body: React.ReactNode
  if (session === undefined) body = <Cargando nombre={nombre} />
  else if (!session) body = <Login adminClaimed={settings?.admin_claimed ?? true} nombre={nombre} />
  else if (role === 'can-claim')
    body = (
      <Puerta nombre={nombre}>
        <div className="entrada">
          <h2>Reclama la administración</h2>
          <p>Aún no hay administrador. ¿Quieres que {session.user.email} sea el administrador del menú? Solo la primera cuenta puede hacerlo.</p>
          <button type="button" className="boton" onClick={claim} aria-disabled={reclamando}>{reclamando ? 'Un momento…' : 'Ser administrador'}</button>
          <button type="button" className="enlace" onClick={signOut}>Cerrar sesión</button>
        </div>
      </Puerta>
    )
  else if (role === 'denied')
    body = (
      <Puerta nombre={nombre}>
        <div className="entrada">
          <h2>Esta cuenta no tiene permisos</h2>
          <p>{session.user.email} no es administradora de este menú. Entra con la cuenta del dueño.</p>
          {fallo ? <p className="nota mal" role="alert">{fallo}</p> : null}
          <button type="button" className="boton quieto" onClick={signOut}>Cerrar sesión</button>
        </div>
      </Puerta>
    )
  else if (role === 'checking' || menu === 'cargando') body = <Cargando nombre={nombre} />
  else {
    // Las cuatro quedan montadas: lo que se está escribiendo en una no se pierde al mirar otra.
    const en = (t: Tab) => (tab === t ? barra : null)
    const sinMenu = (t: Tab) => <Reintentar que="el menú" onClick={loadMenu} barra={en(t)} />
    const vistas: Record<Tab, React.ReactNode> = {
      hoy: menu === 'error' ? sinMenu('hoy') : <TodayTab categories={categories} dishes={dishes} setDishes={setDishes} reload={loadMenu} confirm={confirm} dice={dice} barra={en('hoy')} />,
      platos: menu === 'error' ? sinMenu('platos') : <DishesTab categories={categories} dishes={dishes} reload={loadMenu} confirm={confirm} dice={dice} barra={en('platos')} />,
      ajustes: settings ? <SettingsTab settings={settings} onSaved={setSettings} dice={dice} barra={en('ajustes')} /> : <Reintentar que="los ajustes" onClick={loadSettings} barra={en('ajustes')} />,
      qr: <QrTab url={publicMenuUrl()} name={nombre} dice={dice} barra={en('qr')} />,
    }
    body = (
      <>
        <Tapia nombre={nombre}>
          <nav aria-label="Atajos">
            <a className="claro" href={publicMenuUrl()} target="_blank" rel="noopener">Ver menú</a>
            <button type="button" className="claro" onClick={signOut}>Salir</button>
          </nav>
        </Tapia>
        <main className="papel" ref={papel}>
          <nav className="tabs" aria-label="Secciones">
            <div className="ancho">
              {(Object.keys(TABS) as Tab[]).map((t) => (
                <button key={t} type="button" aria-current={tab === t ? 'page' : undefined} onClick={() => setTab(t)}>{TABS[t]}</button>
              ))}
            </div>
          </nav>
          {(Object.keys(TABS) as Tab[]).map((t) => (
            <div key={t} className="ancho vista" hidden={tab !== t}>{vistas[t]}</div>
          ))}
        </main>
        <Barra aviso={aviso} dentro={setBarra} />
      </>
    )
  }

  return (
    <div style={ESTILO_NEGOCIO}>
      {body}
      {pregunta ? <Pregunta key={pregunta.n} texto={pregunta.texto} responder={pregunta.responder} alCerrar={() => setPregunta((p) => (p === pregunta ? null : p))} /> : null}
    </div>
  )
}

function Reintentar({ que, onClick, barra }: { que: string; onClick: () => unknown; barra: HTMLElement | null }) {
  return (
    <>
      <p className="vacio">No pudimos cargar {que}. Revisa tu conexión e inténtalo de nuevo.</p>
      <EnBarra barra={barra}>
        <p>Falta {que}</p>
        <button type="button" className="boton" onClick={onClick}>Reintentar</button>
      </EnBarra>
    </>
  )
}
