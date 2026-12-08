# Cóbrale · web

Web en **Next.js 16** (App Router, TypeScript, Tailwind). Es la cara de la API de [`backend/`](../../backend/): no habla con pey ni con la base de datos.

## Arranque local

Necesita la API corriendo en `http://localhost:3000` (ver [backend/README.md](../../backend/README.md)).

```bash
cd front/web
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3001
# producción local: npm run build && PORT=3001 npm start (en AWS corre en Docker, ver ../../docs/deploy-aws.md)
```

En el backend, `FRONTEND_URL=http://localhost:3001` para que las ligas (invitaciones, regreso del pago) apunten aquí.

## Pruebas (TDD)

```bash
npm test             # Vitest + Testing Library, una vez
npm run test:watch   # mientras programas
npm run typecheck
npm run lint
npm run build
```

Las pruebas van junto al archivo que prueban (`*.test.ts(x)`); las de varias Server Actions de un tema van en `features/*-actions.test.ts` con los dobles de `test/mocks/server-mocks.ts`. Los componentes `async` del servidor no se prueban con Vitest; su lógica vive en servicios que sí se prueban.

> Vitest 3 + Vite 6 y jsdom 25 a propósito: funcionan con Node 22.9. Las versiones más nuevas piden Node ≥ 22.12.

## Sesión

1. **Entrar** es una Server Action: valida el formulario, llama a `POST /auth/login` y guarda el JWT en la cookie `cobrale_session` (httpOnly, `SameSite=Lax`, `Secure` en producción) con la misma vigencia que el token.
2. Las páginas privadas leen a la persona con `getCurrentUser()` (llama a `GET /me`) **dentro de un `<Suspense>`**, como pide Cache Components. Sin sesión válida, a `/entrar`.
3. **IP del visitante:** con `FRONT_PROXY_SECRET` (el mismo que la API), cada llamada manda la IP del visitante (la última de `X-Forwarded-For`) firmada con ese secreto; sin él, los límites por IP de la API serían uno solo para todos.
4. El JavaScript del navegador nunca ve el token: toda llamada a la API sale del servidor de Next (`shared/api/server-api.ts`, marcado `server-only`).

## Estructura

Como en el backend: primero por **dominio**, luego por **función**. `app/` solo tiene rutas delgadas.

```
src/
├─ app/                    # rutas: page.tsx, layout.tsx (delgadas; usan features/)
│  ├─ entrar/  registro/  invitacion/[token]/  demo/  pago/{gracias,cancelado}/
│  ├─ api/demo/            # Route Handlers de la demo (puente a la API con la cookie de la sesión)
│  ├─ (marketing)/         # página de inicio, /facturar (portal del cliente) y /ayuda (buzón sin sesión)
│  └─ panel/               # layout con la barra; cobros, cobros/nuevo, cobros/[id], qr, facturas, equipo, ajustes, conectar, ayuda, soporte
├─ features/               # un dominio por carpeta
│  ├─ auth/
│  │  ├─ actions/          # Server Actions ('use server'): login, logout
│  │  ├─ components/       # LoginForm
│  │  ├─ services/         # server-only: cookie de sesión, authedRequest, usuario actual
│  │  ├─ policies/         # reglas puras: validar el formulario, vencimiento del token
│  │  └─ constants/  interfaces/  types/
│  ├─ businesses/          # registro del negocio con su API key, ajustes (nombre, API key, webhook)
│  ├─ team/                # equipo: alta directa y edición (rol, tope, activa, contraseña)
│  ├─ invitations/         # ligas de un solo uso, revocar y aceptar (página pública)
│  ├─ whatsapp/            # ligar el número con un código
│  ├─ charges/             # nuevo cobro, lista, detalle con QR/liga, plan B y "Pagado" en vivo
│  │  ├─ actions/          # createCharge, showFallback
│  │  ├─ components/       # NewChargeForm, ChargesTable, ChargeDetail, ChargeStatusPoller…
│  │  ├─ services/         # server-only: listCharges, getCharge; QR a PNG
│  │  └─ policies/  interfaces/  types/
│  ├─ reports/             # inicio del panel: hoy, periodo, cómo te pagan, equipo
│  ├─ qr/                  # QR vigentes de Cóbrale y de la tienda en línea, con cuenta regresiva
│  ├─ online-store/        # conectar la tienda de WooCommerce con su código de solo lectura
│  ├─ help/                # Ayuda: asistente con botones (guion sin IA), lista de configuración y buzón
│  └─ demo/                # chat público: sesión en cookie httpOnly, QR dibujado en el servidor, polling cada 3 s
└─ shared/                 # solo lo que no pertenece a un dominio
   ├─ api/                 # cliente JSON de la API y su versión server-only
   ├─ config/              # variables del servidor
   ├─ format/              # pesos, celular y fecha de la Ciudad de México
   ├─ forms/               # FormState de las Server Actions
   ├─ interfaces/          # tipos que devuelve la API (PublicUser)
   └─ ui/                  # TextField, SelectField, FormAlert, FormNotice, CopyButton y clases compartidas
```

### Reglas

- **`app/` no tiene lógica:** compone componentes de `features/`.
- **Todo acceso a la API pasa por `shared/api/server-api.ts`** desde el servidor (Server Components, Server Actions, Route Handlers).
- **Cada Server Action valida su entrada y se autoriza sola** (lee la sesión); no confía en lo que mande el navegador.
- **Leer la sesión siempre dentro de `<Suspense>`**, nunca en el nivel superior de un layout.
- **Los formularios con Server Action no usan radios ni campos controlados para lo que se envía:** React reinicia el formulario después de la acción; se usa `defaultValue`/`defaultChecked` con lo que regresó la acción.
- **"Pagado" en vivo:** el detalle de un cobro pendiente pide la página otra vez cada 4 s (`router.refresh()`); la API se entera por el webhook de pey o el barrido.
- **Los mensajes de error que ve la persona** vienen de la API (ya están en español) o de un texto genérico; nunca un error interno.
- **Accesibilidad:** cada campo con su `<label>`, errores con `aria-invalid` y `aria-describedby`, alertas con `role="alert"`.
