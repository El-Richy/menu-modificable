import { useRef, useState } from 'react'
import { errorText, supabase } from './client'
import { Puerta, type PuertaHandle } from './Marco'

export function Login({ adminClaimed, nombre }: { adminClaimed: boolean; nombre: string }) {
  const puerta = useRef<PuertaHandle>(null)
  const [mode, setMode] = useState<'entrar' | 'crear'>('entrar')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState('')
  const [fallo, setFallo] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setInfo('')
    setFallo('')
    try {
      if (mode === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Correo o contraseña incorrectos.' : error.message)
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.href } })
        if (error) throw error
        if (!data.session) setInfo('Te enviamos un correo para confirmar la cuenta. Ábrelo y luego vuelve aquí a iniciar sesión.')
      }
      puerta.current?.hacer('feliz')
    } catch (err) {
      setFallo(`No se pudo continuar: ${errorText(err)}`)
      puerta.current?.hacer('niega')
    } finally {
      setBusy(false)
    }
  }
  const cambiar = () => {
    setMode(mode === 'entrar' ? 'crear' : 'entrar')
    setFallo('')
    setInfo('')
  }

  return (
    <Puerta ref={puerta} nombre={nombre}>
      <form onSubmit={submit} className="entrada">
        <h2>{mode === 'entrar' ? 'Inicia sesión' : 'Crea la cuenta del dueño'}</h2>
        <p>{mode === 'entrar' ? 'Para editar el menú del día.' : 'La primera cuenta que se cree podrá reclamar la administración.'}</p>
        <label className="campo">
          <span>Correo</span>
          <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="campo">
          <span>Contraseña</span>
          <input className="input" type="password" required minLength={8} autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {info ? <p className="recado" role="status">{info}</p> : null}
        {fallo ? <p className="nota mal" role="alert">{fallo}</p> : null}
        <button className="boton" aria-disabled={busy}>{busy ? 'Un momento…' : mode === 'entrar' ? 'Entrar' : 'Crear cuenta'}</button>
        {!adminClaimed ? (
          <button type="button" className="enlace" onClick={cambiar}>{mode === 'entrar' ? '¿Primera vez? Crea la cuenta del dueño' : 'Ya tengo cuenta'}</button>
        ) : null}
      </form>
    </Puerta>
  )
}
