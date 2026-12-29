import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { montarCuchara, type Aviso, type Cuchara, type Gesto } from './cuchara'

/** La pared de azulejo con el nombre del negocio, arriba de todo. */
export function Tapia({ nombre, children }: { nombre: string; children?: ReactNode }) {
  return (
    <header className="tapia azul">
      <div className="ancho">
        <div className="fila">
          <p>Panel de administración</p>
          {children}
        </div>
        <h1>{nombre || ' '}</h1>
      </div>
    </header>
  )
}

export function Cargando({ nombre }: { nombre: string }) {
  return (
    <>
      <Tapia nombre={nombre} />
      <main className="papel">
        <div className="ancho esperando">
          <p role="status" className="solo-lector">Cargando…</p>
          <div className="cargando"><div /><div /><div /><div /></div>
        </div>
      </main>
    </>
  )
}

export type PuertaHandle = { hacer: (gesto: Gesto) => void }

/** Las pantallas de entrada: el personaje cuida la puerta. */
export function Puerta({ ref, nombre, children }: { ref?: Ref<PuertaHandle>; nombre: string; children: ReactNode }) {
  const svg = useRef<SVGSVGElement>(null)
  const cuchara = useRef<Cuchara>(null)
  useEffect(() => {
    const c = (cuchara.current = montarCuchara(svg.current!, 'puerta'))
    return () => c.parar()
  }, [])
  useImperativeHandle(ref, () => ({ hacer: (gesto) => cuchara.current?.hacer(gesto) }), [])
  // El nombre va al lado del personaje: la letra se achica si una palabra no cabe entera.
  const larga = Math.max(8, ...nombre.split(/\s+/).map((p) => p.length))
  return (
    <>
      <header className="puerta azul">
        <div className="ancho">
          <h1 style={{ '--larga': larga } as CSSProperties}>{nombre || ' '}</h1>
          <svg ref={svg} aria-hidden="true" />
        </div>
        <div className="meson" />
      </header>
      <main className="papel sola">{children}</main>
    </>
  )
}

/** La barra de abajo: cada pestaña pone lo suyo con EnBarra, y el personaje se asoma cuando hay algo que decir. */
export function Barra({ aviso, dentro }: { aviso: Aviso | null; dentro: (el: HTMLElement | null) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const cuchara = useRef<Cuchara>(null)
  const [habla, setHabla] = useState(false)
  useEffect(() => {
    const c = (cuchara.current = montarCuchara(svg.current!, 'barra'))
    return () => c.parar()
  }, [])
  useEffect(() => {
    if (!aviso) return
    setHabla(true)
    cuchara.current?.hacer(aviso.gesto)
    const t = window.setTimeout(() => setHabla(false), 2200 + aviso.texto.length * 35)
    return () => window.clearTimeout(t)
  }, [aviso])
  return (
    <div className={`barra ${habla ? 'habla' : ''}`}>
      <div className="asomada" aria-hidden="true"><svg ref={svg} /></div>
      <div className="dice" role="status"><p>{aviso?.texto}</p></div>
      <div ref={dentro} className="barra-dentro" />
    </div>
  )
}

/** Lo que muestra la barra mientras esta pestaña está a la vista. */
export const EnBarra = ({ barra, children }: { barra: HTMLElement | null; children: ReactNode }) => (barra ? createPortal(children, barra) : null)

/** Título con el trazo a mano del menú. */
export const Titulo = ({ children, nota }: { children: ReactNode; nota?: ReactNode }) => (
  <div className="titulo">
    <h2>{children}</h2>
    {nota ? <span>{nota}</span> : null}
  </div>
)
