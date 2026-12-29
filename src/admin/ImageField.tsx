import { useRef, type ReactNode } from 'react'
import { errorText, uploadImage } from './client'
import { FotoIcon } from './iconos'

type Props = {
  value: string
  onChange: (v: string) => void
  folder: 'platos' | 'logo'
  /** Cómo se llama lo que se sube: «foto» o «logo». */
  que: 'foto' | 'logo'
  busy: boolean
  setBusy: (b: boolean) => void
  onError: (texto: string) => void
  /** Cómo va quedando, a la izquierda. */
  vista?: ReactNode
}

/** Foto: subir desde el celular o pegar un enlace. */
export function ImageField({ value, onChange, folder, que, busy, setBusy, onError, vista }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const pick = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      onChange(await uploadImage(file, folder))
    } catch (e) {
      onError(`No se pudo subir la imagen: ${errorText(e)}`)
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }
  return (
    <div role="group" aria-label={que === 'foto' ? 'Foto (opcional)' : 'Logo (opcional)'}>
      <p className="rotulo" aria-hidden="true">{que === 'foto' ? 'Foto' : 'Logo'} <small>(opcional)</small></p>
      <div className={`foto ${vista ? '' : 'sola'}`}>
        {vista}
        <div>
          <label className="boton quieto">
            {que === 'logo' ? <FotoIcon /> : null}
            {busy ? 'Subiendo…' : `${value ? 'Cambiar' : 'Subir'} ${que}`}
            <input ref={input} className="solo-lector" type="file" accept="image/*" disabled={busy} onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          {value ? <button type="button" className="rojo" onClick={() => onChange('')}>Quitar</button> : null}
        </div>
        <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder="…o pega un enlace https://" inputMode="url" autoComplete="off" aria-label={`Enlace ${que === 'foto' ? 'de la foto' : 'del logo'}`} />
      </div>
    </div>
  )
}
