import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from 'react'
import { formatMoney } from '@/lib/order'
import { COLORES, LETRAS, PORTADA } from './config'
import { montarEscena, type Escena } from './escena'
import type { PlatoPortada } from './hoy'
import { mezcla } from './local.js'
import './portada.css'

export type PortadaHandle = { reaccionar: (especial: boolean) => void }

type Props = {
  ref?: Ref<PortadaHandle>
  nombre: string
  lema?: string
  logo?: string | null
  fecha: string
  platos: PlatoPortada[]
  onAgregar: (id: number, foto: HTMLElement | null) => void
}

// Los colores de la escena salen todos del color del negocio.
const [fondo, hondo, acento, sobreAcento, prenda, prendaFilo] = COLORES[PORTADA.color]
const [letra, peso] = LETRAS[PORTADA.letra]
const tono = (p: number) => mezcla(fondo, '#ffffff', p)
const estilo = {
  '--fondo': fondo, '--hondo': hondo, '--acento': acento, '--sobre-acento': sobreAcento,
  '--prenda': prenda, '--prenda-filo': prendaFilo, '--cuadro': `${prenda}8c`,
  '--t0': mezcla(fondo, hondo, PORTADA.color === 'noche' ? 1 : 0.85), '--t1': tono(0.1), '--t2': tono(0.22), '--t3': tono(0.42),
  '--letra': `'${letra}'`, '--peso': peso,
} as CSSProperties

export function Portada({ ref, nombre, lema, logo, fecha, platos, onAgregar }: Props) {
  const raiz = useRef<HTMLElement>(null)
  const escena = useRef<Escena>(null)
  const [ver, setVer] = useState({ i: 0, dir: 1 })

  useEffect(() => {
    escena.current = montarEscena(raiz.current!, (i, dir) => setVer({ i, dir }))
    return () => escena.current?.destruir()
  }, [])
  useEffect(() => escena.current?.ponerPlatos(platos), [platos])
  useImperativeHandle(ref, () => ({ reaccionar: (especial) => escena.current?.reaccionar(especial) }), [])
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', fondo)
  }, [])

  const plato = platos[ver.i] ?? platos[0]

  return (
    <header ref={raiz} className="portada" style={estilo}>
      <div className="local" aria-hidden="true" />
      <div className="marca">
        {logo ? <img src={logo} alt="" className="logo" width={44} height={44} /> : null}
        <p className="hoy">Menú de hoy, {fecha}</p>
        <h1>{nombre}</h1>
        {lema ? <p className="lema">{lema}</p> : null}
      </div>
      <div className="escena" role="group" aria-label="Platos de hoy">
        <div className="lanzado" hidden>
          <div className="reves" />
          <div className="cara" />
        </div>
        <svg className="actor" aria-hidden="true" />
        <svg className="campana" viewBox="0 0 60 48" aria-hidden="true">
          <g className="ondas" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
            <path d="M5 22Q2 15 6 8" />
            <path d="M55 22Q58 15 54 8" />
          </g>
          <g className="badajo">
            <path d="M27 6H33V14H27z" fill="#2b2019" />
            <circle cx="30" cy="6" r="4.5" fill="#fff3c9" stroke="#2b2019" strokeWidth="2" />
          </g>
          <path d="M10 38C10 22 18 13 30 13S50 22 50 38z" fill="var(--acento)" stroke="#2b2019" strokeWidth="2.6" />
          <path d="M16 32C17 24 21 19 27 17.5" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" opacity=".8" />
          <path d="M6 38H54V43Q54 45 52 45H8Q6 45 6 43z" fill="#3a2b20" stroke="#2b2019" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <button type="button" className="timbre" aria-label="Tocar el timbre" />
        <button type="button" className="toca" aria-label="Tocar al personaje" />
        <p className="globo calla" aria-live="polite" />
      </div>
      {plato ? (
        <>
          <div className="ficha">
            <div key={plato.id} className="dato" style={{ '--dir': ver.dir } as CSSProperties}>
              <h2>{plato.nombre}</h2>
              <span className="precio">
                {formatMoney(plato.precio)}
                {plato.especial ? <small> especial de hoy</small> : null}
              </span>
            </div>
            <button type="button" className="agregar" onClick={() => onAgregar(plato.id, raiz.current!.querySelector<HTMLElement>('.cara'))} aria-label={`Agregar ${plato.nombre}`}>
              Agregar
            </button>
          </div>
          {platos.length > 1 ? (
            <div className="flechas">
              <button type="button" onClick={() => escena.current?.ir(-1)} aria-label="Plato anterior">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
              </button>
              <button type="button" onClick={() => escena.current?.ir(1)} aria-label="Plato siguiente">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          ) : null}
        </>
      ) : null}
    </header>
  )
}
