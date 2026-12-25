export type NombreLocal = 'cocina' | 'parrilla' | 'cafeteria' | 'casa'
export const mezcla: (a: string, b: string, p: number) => string
export const LOCALES: Record<NombreLocal, { n: string }>
export type Medidas = { w: number; h: number; x0: number; riel: number; k: number; kl: number; lx: number; luzX: number; luzY: number; luz: boolean; ly: number; suelo: number }
export class Local {
  constructor(caja: HTMLElement)
  m?: Medidas
  poner(tipo: NombreLocal): void
  medir(m: Medidas): void
  soplo(fuerza: number, x?: number): void
  paso(dt: number): void
  baja(px: number): void
}
export const fondoPared: (local: NombreLocal) => string
