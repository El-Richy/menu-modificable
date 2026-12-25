export const n2: (v: number) => string
export type Tipo = 'cuchara' | 'hamburguesa' | 'taza' | 'arepa'
export const TIPOS: Record<Tipo, { alto: number; mango?: boolean; hombro: [number, number] }>
export class Personaje {
  constructor(svg: SVGSVGElement, tipo: Tipo, quieto?: () => boolean)
  svg: SVGSVGElement
  t: (typeof TIPOS)[Tipo]
  mirada: [number, number] | null
  pose: string
  gesto: [string, number] | null
  trae: boolean
  golpea: boolean
  hacer(gesto: string, dura?: number): void
  saltar(v?: number): void
  empujar(x: number, y?: number): void
  mano(l?: 1 | -1): [number, number]
  paso(dt: number): void
}
