// Los íconos que solo usa el panel; los demás están en ui/icons. La clase «i» (admin.css) les da el trazo.
const Icono = ({ d }: { d: string }) => (
  <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
)
export const BuscaIcon = () => <Icono d="M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 20 20" />
export const FlechaIcon = () => <Icono d="M6 9l6 6 6-6" />
export const SigueIcon = () => <Icono d="M6 12h13M13 6l6 6-6 6" />
export const FotoIcon = () => <Icono d="M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7" />
