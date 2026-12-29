# Menú modificable

Menú digital para un restaurante cuya carta **cambia todos los días**. El dueño mantiene su catálogo de platos una sola vez y cada mañana solo prende o apaga lo que hay hoy desde el celular. Los clientes escanean un QR, ven el menú del día y envían su pedido por WhatsApp.

- **Menú público:** https://el-richy.github.io/menu-modificable/
- **Panel de administración:** https://el-richy.github.io/menu-modificable/admin/

## Cómo funciona

| Página | Para quién | Qué hace |
| --- | --- | --- |
| `/` | Clientes | Muestra solo los platos disponibles hoy, agrupados por categoría. Carrito con cantidades, nombre, «comer aquí» (con mesa) o «para recoger», nota para la cocina y botón **Enviar pedido por WhatsApp** (`wa.me`). Se actualiza en vivo cuando el dueño cambia algo. |
| `/admin/` | Dueño | Login con correo y contraseña. Pestañas **Hoy** (interruptores de disponibilidad, «nuevo día», especial rápido), **Platos** (catálogo y categorías, con fotos), **Ajustes** (nombre, logo, WhatsApp, horario, aviso) y **QR** (descargar PNG, imprimir, copiar enlace). |

### El flujo diario (menos de un minuto)

1. Abre `/admin/` en el celular (queda la sesión guardada).
2. En **Hoy**, desliza «Desliza para empezar un nuevo día»: todo queda apagado.
3. Prende con los interruptores lo que hay hoy.
4. ¿Algo nuevo? Toca **Especial** en la barra de abajo: nombre + precio, y aparece de una vez como «Especial del día».

El QR apunta siempre a la misma dirección, así que se imprime una sola vez.

## La portada

El menú abre con un personaje en la barra del local que presenta los platos de hoy: primero los marcados como **especial del día** y, si faltan, el primero con imagen de cada categoría (hasta cuatro). Se cambia de plato con las flechas o deslizando. Al tocar el **timbre** del mesón, suena (sintetizado en el navegador, sin archivo de audio). En un iPhone con el interruptor de silencio puesto puede no sonar.

El nombre, el lema, el logo, el horario y el aviso salen de *Ajustes*. Lo de diseño de cada negocio está en [`src/portada/config.ts`](src/portada/config.ts): color, letra, fondo (cocina, parrilla, cafetería o casa), personaje (cuchara, hamburguesa, taza o arepa), frases y **platos dibujados**. Un plato que no esté en `dibujos` sale con su foto servida en un plato; para usar solo fotos, deja `dibujos: {}`. Los que van en `quietos` (vasos altos) no ruedan.

## La carta

La hoja del menú sube sobre la portada y usa su mismo color, letra y azulejo (`src/portada/colores.ts` los toma de `config.ts`; los estilos están en `src/menu/carta.css`). Cada categoría abre con un **plato grande** en una tarjeta de azulejo: el especial del día con imagen; si no hay, el primero dibujado y, si no, el primero con foto. El resto va en filas, servido en plato. Los dibujos entran rodando al bajar (solo CSS; donde el navegador no lo soporta, salen quietos). Con algo en el pedido, el personaje se asoma sobre la barra y comenta.

## El panel

Usa el estilo del menú: los colores, la letra y el azulejo salen de `src/portada/config.ts`, y el papel y la tinta de `src/menu/papel.css`, que comparten los dos. La barra de abajo dice cómo va cada pestaña y ofrece lo siguiente; el personaje se asoma ahí para avisar (también los errores) y cuida la puerta en las pantallas de entrada. Los estilos están en `src/admin/admin.css`.

El panel anterior, de vidrio líquido, está completo en el commit `e11b10a`. Sus componentes siguen en `src/components/liquid-glass/` (y su fondo en `src/ui/Backdrop.tsx`), aunque hoy ninguna página los carga, para poder retomar ese estilo.

## Primera configuración (una sola vez)

1. Entra a `/admin/` y toca **«¿Primera vez? Crea la cuenta del dueño»** (solo aparece mientras no haya administrador). Usa tu correo y una contraseña de 8+ caracteres.
   - Si Supabase pide confirmar el correo, abre el enlace que te llega y vuelve a `/admin/` a iniciar sesión.
   - Alternativa sin correo: en Supabase → *Authentication → Users → Add user → Create new user*, marca *Auto Confirm User*, y luego inicia sesión en `/admin/`.
2. Toca **Ser administrador**. Solo la **primera** cuenta puede hacerlo; después nadie más puede reclamarlo.
3. Recomendado: en Supabase → *Authentication → Sign In / Providers → Email*, desactiva **Allow new users to sign up** para que nadie más cree cuentas.
4. En **Ajustes**, pon el nombre del restaurante y el **número de WhatsApp** (por ejemplo `300 123 4567`; se guarda como `573001234567`). Toca «Probar WhatsApp».
5. En **Platos**, borra los datos de ejemplo y carga tus platos. En **QR**, descarga o imprime el código.

## Tecnología

- [Vite](https://vite.dev) + React 19 + TypeScript + Tailwind CSS v4.
- [Supabase](https://supabase.com): base de datos Postgres con RLS, autenticación, Realtime y Storage (bucket `menu-images` para fotos y logo).
- [Liquid Glass UI](https://liquidglass.onemorethink.dev) (MIT): guardado para retomarlo después; ver «El panel» y [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- Portada en `src/portada/`: SVG y CSS, sin librerías. Se anima solo mientras está en pantalla y se queda quieta si no pasa nada.
- Animaciones: platos que entran rodando, el plato que salta de su foto al pedido al agregarlo, total animado y hoja del pedido deslizante. Todo respeta `prefers-reduced-motion`.
- `qrcode` para generar el QR en el navegador.

## Base de datos

Migraciones en [`supabase/migrations/`](supabase/migrations/):

- `categories`, `dishes` (precio entero en COP, `is_available` = visible hoy, `is_special`, `is_example`), `settings` (una sola fila), `admins` (`user_id` → `auth.users`).
- **RLS en todo**: cualquiera puede leer categorías, ajustes y **solo los platos disponibles**; solo quien está en `admins` puede escribir. La primera cuenta puede insertarse en `admins` únicamente si la tabla está vacía (funciones auxiliares `security definer` en el esquema no expuesto `private`).
- Un trigger actualiza `settings.menu_updated_at` en cada cambio del menú; el menú público escucha esa fila por Realtime y se recarga (así también desaparecen al instante los platos que se apagan).
- Datos de ejemplo marcados con `is_example = true` (se borran desde el panel con «Borrar ejemplos»).

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:5173/menu-modificable/
npm test           # pruebas del carrito, el mensaje de WhatsApp, los platos de la portada y el panel
npm run build
```

La URL y la llave **publicable** de Supabase están en `src/lib/supabase.ts` (se pueden cambiar con `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`). La llave publicable es segura en el navegador porque la base está protegida con RLS. **Nunca** pongas la llave `service_role`/secret en este repo.

## Despliegue

Cada push a `main` ejecuta `.github/workflows/deploy.yml`: instala, corre las pruebas, compila y publica `dist/` en GitHub Pages. Si cambias el nombre del repo, ajusta `base` en `vite.config.ts` (o define `VITE_BASE`).

## Estado (revisado el 21 dic 2026)

**Es un repositorio de prueba y se deja así.** No hay restaurante real detrás: el menú sirve para probar el diseño, el panel de administración y el flujo de pedido por WhatsApp con datos de ejemplo.

Construido y desplegado: el menú público y `/admin/` responden (200) en GitHub Pages, `npm test` pasa (11 pruebas del carrito y del mensaje de WhatsApp) y `npm run build` compila. El esquema tiene RLS en las cuatro tablas y en el bucket de imágenes, y no hay llaves secretas en el repo ni en su historial.

Datos de ejemplo: la migración `20261210000100_example_data.sql` carga 3 categorías y 7 platos, y `20261221000000_more_example_data.sql` suma 4 categorías y 12 platos más (varios sin disponibilidad y uno «especial») para ver el menú con muchos platos. **Ambas ya están aplicadas en Supabase (la segunda, el 21 dic 2026): no hay que volver a correrlas**, porque duplicarían las categorías. Todo lo de ejemplo se borra con la línea que trae cada archivo.

Lo que lee la base pública hoy: 7 categorías y 15 platos disponibles, todos de ejemplo; cuenta de administrador ya reclamada, nombre «Mi Restaurante» y WhatsApp vacío. Para probar el envío del pedido hay que poner un número en *Ajustes*.

## Si algún día se usa de verdad

1. En **Ajustes**: nombre, WhatsApp, horario y aviso; tocar «Probar WhatsApp».
2. En **Platos**: «Borrar ejemplos» y cargar la carta real con fotos; en **QR**, imprimir el código.
3. En Supabase → *Authentication → Sign In / Providers → Email*: desactivar «Allow new users to sign up».

Sobre la llave de Supabase: la de `src/lib/supabase.ts` es la **publishable**, pública por diseño y protegida por RLS; no hace falta rotarla por estar en el repo. Si Sebas decide rotarla: en Supabase → *Project Settings → API Keys*, crear una publishable nueva, cambiarla en `src/lib/supabase.ts` (o definir `VITE_SUPABASE_KEY` en el workflow), hacer push para que se redespliegue, comprobar menú y admin, y solo entonces revocar la vieja. La `service_role`/secret nunca debe entrar al repo.

## Pendiente (menor)

Nada por ahora.
