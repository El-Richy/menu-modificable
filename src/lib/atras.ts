import { useEffect, useRef } from 'react'

type Pasos = { hay: () => boolean; cerrar: () => void; empujar: () => void; volver: () => void }

/**
 * Mientras la hoja está abierta hay una entrada de más en el historial: «Atrás» la cierra, y al
 * cerrarla con la × la entrada se retira. `volver()` avisa después (con `volvio`), así que lo que
 * cambie mientras tanto se revisa al llegar ese aviso.
 */
export function atrasDeHoja({ hay, cerrar, empujar, volver }: Pasos) {
  let puesta = false
  let yendo = false
  const revisar = () => {
    const h = hay()
    if (yendo || h === puesta) return
    puesta = h
    if (h) empujar()
    else {
      yendo = true
      volver()
    }
  }
  const volvio = () => {
    if (yendo) {
      yendo = false
      revisar()
    } else if (puesta) {
      puesta = false
      cerrar()
    }
  }
  return { revisar, volvio }
}

/** «Atrás» cierra la hoja en vez de sacar del menú. */
export function useAtras(abierta: boolean, cerrar: () => void) {
  const ahora = useRef({ abierta, cerrar })
  const atras = useRef<ReturnType<typeof atrasDeHoja>>(null)
  useEffect(() => {
    // Si la página se recargó con la hoja abierta, la entrada quedó sin dueño.
    if (history.state?.hoja) {
      history.replaceState(null, '')
      history.back()
    }
    const a = atrasDeHoja({
      hay: () => ahora.current.abierta,
      cerrar: () => ahora.current.cerrar(),
      empujar: () => history.pushState({ hoja: true }, ''),
      volver: () => history.back(),
    })
    atras.current = a
    window.addEventListener('popstate', a.volvio)
    return () => window.removeEventListener('popstate', a.volvio)
  }, [])
  useEffect(() => {
    ahora.current = { abierta, cerrar }
    atras.current?.revisar()
  }, [abierta, cerrar])
}
