import { useEffect, useRef, useState } from 'react'
import { formatMoney } from '@/lib/order'

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Cuenta hasta el nuevo total con una curva suave. */
export function AnimatedMoney({ value, className }: { value: number; className?: string }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    if (reduced()) {
      setShown(value)
      from.current = value
      return
    }
    const start = performance.now()
    const a = from.current
    const duration = 450
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      const v = a + (value - a) * eased
      setShown(v)
      from.current = v
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return (
    // Lo que se oye es el total final, una vez; los pasos de la cuenta son solo para la vista.
    <span className={className}>
      <span aria-hidden="true">{formatMoney(shown)}</span>
      <span className="sr-only" aria-live="polite">{formatMoney(value)}</span>
    </span>
  )
}
