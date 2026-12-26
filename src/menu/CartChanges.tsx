import { changeText, type CartChange } from '@/lib/order'

/** Qué cambió en el menú desde que el cliente armó su pedido. Se queda hasta que lo cierre. */
export function CartChanges({ changes, onSeen }: { changes: CartChange[]; onSeen: () => void }) {
  return (
    <div className="cambios" role="status">
      <p>Tu pedido cambió</p>
      <ul>{changes.map((c) => <li key={c.id}>{changeText(c)}</li>)}</ul>
      <button type="button" onClick={onSeen}>Entendido</button>
    </div>
  )
}
