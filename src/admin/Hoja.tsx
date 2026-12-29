import { useEffect, useImperativeHandle, useRef, type FormEvent, type ReactNode, type Ref } from 'react'
import { CloseIcon } from '@/ui/icons'

const SALIDA = 320 // ms que tarda en irse (admin.css)

/** Un <dialog> que entra y sale con movimiento. `alCerrar` llega cuando ya se fue. */
function useDialogo(alCerrar: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  const enFondo = useRef(false)
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    void d.offsetWidth // sin esto, el navegador se salta la entrada
    d.classList.add('abre')
    return () => { if (d.open) d.close() }
  }, [])
  const cerrar = () => {
    const d = ref.current
    if (!d?.classList.contains('abre')) return
    d.classList.remove('abre')
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.setTimeout(() => { if (d.open) d.close() }, quieto ? 0 : SALIDA)
  }
  const props = {
    ref,
    // Elegir archivo también lanza «cancel» si la persona se arrepiente: ese no cierra la hoja.
    onCancel: (e: React.SyntheticEvent) => {
      if (e.target !== e.currentTarget) return
      e.preventDefault()
      cerrar()
    },
    onClose: (e: React.SyntheticEvent) => { if (e.target === e.currentTarget && !ref.current?.open) alCerrar() },
    // Solo cuenta si el toque empezó afuera: seleccionar un texto y soltar en el fondo no cierra.
    onPointerDown: (e: React.PointerEvent) => { enFondo.current = e.target === e.currentTarget },
    onClick: (e: React.MouseEvent) => { if (e.target === e.currentTarget && enFondo.current) cerrar() },
  }
  return { cerrar, props }
}

export type HojaHandle = { cerrar: () => void }
type HojaProps = {
  ref?: Ref<HojaHandle>
  titulo: string
  onSubmit: (e: FormEvent) => void
  alCerrar: () => void
  /** Lo que falta o falló, junto a los botones. */
  falta?: string
  pie: ReactNode
  children: ReactNode
}

/** Formulario que sube desde abajo en el celular y entra por un lado en el computador. */
export function Hoja({ ref, titulo, onSubmit, alCerrar, falta, pie, children }: HojaProps) {
  const { cerrar, props } = useDialogo(alCerrar)
  useImperativeHandle(ref, () => ({ cerrar }))
  return (
    <dialog className="hoja" aria-labelledby="hoja-titulo" {...props}>
      <form onSubmit={onSubmit} noValidate>
        <header>
          <h2 id="hoja-titulo">{titulo}</h2>
          <button type="button" className="redondo" onClick={cerrar} aria-label="Cerrar"><CloseIcon className="i" /></button>
        </header>
        <div className="campos">{children}</div>
        <p className="nota mal falta" role="alert">{falta}</p>
        <footer>{pie}</footer>
      </form>
    </dialog>
  )
}

export type ConfirmText = { title: string; description?: string; action: string; /** Borra algo: el botón va en rojo. */ peligro?: boolean }
export type Confirm = (t: ConfirmText) => Promise<boolean>

export function Pregunta({ texto, responder, alCerrar }: { texto: ConfirmText; responder: (si: boolean) => void; alCerrar: () => void }) {
  const { cerrar, props } = useDialogo(() => {
    responder(false) // si ya dijo que sí, esto no cambia nada
    alCerrar()
  })
  const contesta = (si: boolean) => {
    responder(si)
    cerrar()
  }
  return (
    <dialog className="pregunta" aria-labelledby="pregunta-titulo" {...props}>
      <div>
        <h2 id="pregunta-titulo">{texto.title}</h2>
        {texto.description ? <p>{texto.description}</p> : null}
        <footer>
          <button type="button" className="boton quieto" onClick={() => contesta(false)}>Cancelar</button>
          <button type="button" className={`boton ${texto.peligro ? 'peligro' : ''}`} onClick={() => contesta(true)}>{texto.action}</button>
        </footer>
      </div>
    </dialog>
  )
}
