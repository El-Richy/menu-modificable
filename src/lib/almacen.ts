// localStorage puede faltar o fallar (bloqueado por el navegador, modo privado, lleno). El menú
// tiene que abrir y dejar pedir igual: solo se pierde recordar el pedido al recargar.
export function leer(llave: string): string | null {
  try { return localStorage.getItem(llave) } catch { return null }
}

export function guardar(llave: string, valor: string): void {
  try { localStorage.setItem(llave, valor) } catch { /* sin guardar */ }
}

/** Lo que vale solo para esta visita (la mesa, la nota): sobrevive a recargar, no a cerrar la pestaña. */
export const visita = {
  leer(llave: string): string | null {
    try { return sessionStorage.getItem(llave) } catch { return null }
  },
  guardar(llave: string, valor: string): void {
    try { sessionStorage.setItem(llave, valor) } catch { /* sin guardar */ }
  },
}
