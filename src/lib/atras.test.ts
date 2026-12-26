import { expect, it } from 'vitest'
import { atrasDeHoja } from './atras'

// Un historial de mentira: volver() avisa después, como en el navegador.
function prueba() {
  let abierta = false, entradas = 0, porAvisar = 0
  const a = atrasDeHoja({ hay: () => abierta, cerrar: () => { abierta = false }, empujar: () => { entradas++ }, volver: () => { entradas--; porAvisar++ } })
  return {
    poner(v: boolean) { abierta = v; a.revisar() },
    avisar() { while (porAvisar) { porAvisar--; a.volvio() } },
    atras() { if (!entradas) return 'se fue'; entradas--; a.volvio(); return 'sigue' },
    get abierta() { return abierta },
    get entradas() { return entradas },
  }
}

it('«Atrás» cierra la hoja y el siguiente ya sale del menú', () => {
  const p = prueba()
  p.poner(true)
  expect(p.atras()).toBe('sigue')
  expect(p.abierta).toBe(false)
  expect(p.atras()).toBe('se fue')
})

it('cerrar con la × no deja entradas de más, ni al volver a abrir enseguida', () => {
  const p = prueba()
  p.poner(true); p.poner(false); p.avisar()
  expect(p.entradas).toBe(0)
  p.poner(true); p.poner(false); p.poner(true)
  p.avisar()
  expect([p.abierta, p.entradas]).toEqual([true, 1])
})
