import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Una hoja de estilos o un script de otro servidor detienen el dibujo de la página: si no contesta, queda en blanco.
describe.each(['index.html', 'admin/index.html'])('%s', (pagina) => {
  const html = readFileSync(pagina, 'utf8')
  it('no espera estilos ni scripts de otros servidores', () => {
    const enlaces = [...html.matchAll(/<link\b[^>]*>/g)].map(([l]) => l).filter((l) => l.includes('rel="stylesheet"'))
    const scripts = [...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map((m) => m[1])
    expect([...enlaces, ...scripts].filter((x) => x.includes('//'))).toEqual([])
  })
})

it('las letras del sitio están en el proyecto', () => {
  const css = readFileSync('src/styles.css', 'utf8')
  const archivos = [...new Set([...css.matchAll(/url\((\.\/fuentes\/[^)]+)\)/g)].map((m) => m[1]))]
  expect(archivos).toHaveLength(2)
  for (const a of archivos) expect(readFileSync(`src/${a}`).subarray(0, 4).toString()).toBe('wOF2')
})
