import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { COLORES, PORTADA } from '@/portada/config'
import { DownloadIcon, PrintIcon } from '@/ui/icons'
import type { Dice } from './cuchara'
import { EnBarra, Titulo } from './Marco'

const HONDO = COLORES[PORTADA.color][1]

export function QrTab({ url, name, dice, barra }: { url: string; name: string; dice: Dice; barra: HTMLElement | null }) {
  const [png, setPng] = useState('') // para imprimir y descargar: casi negro, el que mejor lee cualquier celular
  const [ver, setVer] = useState('') // el de la pantalla, con el color del negocio

  useEffect(() => {
    const opts = { errorCorrectionLevel: 'M' as const, margin: 2, width: 1024, color: { dark: '#1c1917', light: '#ffffff' } }
    QRCode.toDataURL(url, opts).then(setPng)
    QRCode.toDataURL(url, { ...opts, color: { ...opts.color, dark: HONDO } }).then(setVer)
  }, [url])

  const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'menu'

  const print = () => {
    const w = window.open('', '_blank', 'width=600,height=800')
    if (!w) return dice('Permite las ventanas emergentes para imprimir', 'niega')
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>QR · ${escapeHtml(name)}</title>
<style>body{font-family:system-ui,sans-serif;text-align:center;padding:48px}h1{font-size:28px;margin:0 0 8px}p{color:#444;margin:0 0 24px}img{width:320px;height:320px}small{display:block;margin-top:16px;color:#666;word-break:break-all}</style></head>
<body><h1>${escapeHtml(name)}</h1><p>Escanea para ver el menú de hoy y pedir por WhatsApp</p><img src="${png}" alt="Código QR del menú"><small>${escapeHtml(url)}</small>
<script>window.onload=()=>{window.print()}</script></body></html>`)
    w.document.close()
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      dice('Enlace copiado')
    } catch {
      dice('No pude copiarlo. Mantén presionado el enlace para copiarlo.', 'niega')
    }
  }

  return (
    <div className="lados">
      <section className="tarjeta azul qr">
        <div className="codigo">{ver ? <img src={ver} alt="Código QR del menú" /> : null}</div>
        <h2>{name}</h2>
        <p>Escanea para ver el menú de hoy y pedir por WhatsApp</p>
      </section>
      <div className="campos">
        <Titulo>Código QR del menú</Titulo>
        <p>Este QR siempre abre el mismo enlace, así que imprímelo una sola vez: el menú que muestra cambia solo cada día.</p>
        <p className="url">{url}</p>
        <div className="botones">
          <button type="button" className="boton quieto" onClick={print} disabled={!png}><PrintIcon className="i" />Imprimir</button>
          <a className="boton quieto" href={png || undefined} download={`qr-${slug}.png`}><DownloadIcon className="i" />Descargar PNG</a>
        </div>
      </div>
      <EnBarra barra={barra}>
        <p>Un QR para siempre</p>
        <button type="button" className="boton" onClick={copy}>Copiar enlace</button>
      </EnBarra>
    </div>
  )
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}
