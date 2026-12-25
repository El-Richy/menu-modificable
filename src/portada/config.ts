// Todo lo que cambia de un negocio a otro en la portada. El nombre, el lema y los platos salen de la
// carta (panel de administración); aquí va lo que es de diseño.
import carne from './dibujos/carne.webp'
import combo from './dibujos/combo.webp'
import empanadas from './dibujos/empanadas.webp'
import frutos from './dibujos/frutos.webp'
import limonada from './dibujos/limonada.webp'
import salmon from './dibujos/salmon.webp'
import sopa from './dibujos/sopa.webp'
import tostada from './dibujos/tostada.webp'
import type { NombreLocal } from './local.js'
import type { Tipo } from './personaje.js'

/** [fondo, hondo, acento, texto sobre el acento, prenda del personaje, borde de la prenda] */
export const COLORES = {
  peltre: ['#1f56b3', '#143c84', '#ffc53d', '#2a1703', '#e23b2e', '#7d120c'],
  aji: ['#bd2d1c', '#8a1b0e', '#ffd25a', '#2a1703', '#2458b4', '#102f68'],
  aguacate: ['#33713a', '#1f4e27', '#ffd25a', '#2a1703', '#e0452e', '#7d1a0c'],
  mora: ['#75234f', '#501234', '#ffb59c', '#3a0d22', '#f2a93b', '#8a5206'],
  brasa: ['#b8500f', '#863505', '#ffe08a', '#2a1703', '#1d6b62', '#0b3a35'],
  noche: ['#26221f', '#14110f', '#ff9a52', '#2a1303', '#ff9a52', '#7a3a0b'],
} as const

/** Letra de los títulos: [familia, peso]. */
export const LETRAS = {
  fraunces: ['Fraunces', 650],
  gabarito: ['Gabarito', 800],
  space: ['Space Grotesk', 700],
  young: ['Young Serif', 400],
} as const

export const PORTADA = {
  color: 'peltre' as keyof typeof COLORES,
  letra: 'fraunces' as keyof typeof LETRAS,
  local: 'cocina' as NombreLocal, // cocina, parrilla, cafeteria o casa
  personaje: 'cuchara' as Tipo, // cuchara, hamburguesa, taza o arepa
  /** Platos dibujados, por nombre. El que no esté aquí sale con su foto; con buenas fotos del negocio, {}. */
  dibujos: {
    'Carne guisada sin afán': carne,
    'Salmón con verduras salteadas': salmon,
    'Combo hamburguesa terca': combo,
    'Crema de ahuyama': sopa,
    'Empanadas de pollo y queso': empanadas,
    'Tostada terca': tostada,
    'Limonada de la casa': limonada,
    'Refresco de frutos rojos': frutos,
  } as Record<string, string>,
  /** Dibujos que no ruedan al llegar: un vaso de lado se riega. */
  quietos: [limonada, frutos] as string[],
  /** Lo que dice el personaje. {plato} es el primero de los platos de hoy. */
  frases: {
    hola: 'Hoy toca {plato}. Punto.',
    otro: ['¿Eso? El primero está mejor.', 'Bueno… también sirve.', 'Mire que se acaba.'],
    vuelve: '¿Ve? Yo le dije.',
    toca: ['Que no. Lo de hoy.', 'No me va a convencer.', 'Terca, sí. Pero con razón.'],
    suma: '¡Por fin alguien me hace caso!',
    suma2: 'Está bien. Mañana, lo de hoy.',
  },
}
