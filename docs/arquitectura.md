# Arquitectura de Cóbrale

Cómo está armado Cóbrale hoy: qué piezas hay, cómo viaja un cobro, qué guarda la base de datos y dónde corre. Los diagramas son [Mermaid](https://mermaid.js.org) y GitHub los dibuja solo.

- [1. Vista general](#1-vista-general)
- [2. Módulos de la API](#2-módulos-de-la-api)
- [3. Un cobro de principio a fin](#3-un-cobro-de-principio-a-fin)
- [4. Estados del cobro y del intento](#4-estados-del-cobro-y-del-intento)
- [5. Modelo de datos](#5-modelo-de-datos)
- [6. Roles y giros](#6-roles-y-giros)
- [7. Cobrar por WhatsApp](#7-cobrar-por-whatsapp)
- [8. Facturación](#8-facturación)
- [9. Infraestructura en AWS](#9-infraestructura-en-aws)
- [10. Decisiones de diseño](#10-decisiones-de-diseño)

## 1. Vista general

Tres formas de cobrar (web, app móvil y WhatsApp) hablan con **una sola API**. La API es la única que habla con pey, con la API key **de cada negocio**, guardada cifrada.

```mermaid
flowchart LR
  subgraph Comercio["Comercio (admin y vendedores)"]
    WEB["Web<br/>Next.js 16"]
    APP["App móvil<br/>Expo SDK 58"]
    WA["WhatsApp<br/>del vendedor"]
  end
  subgraph Cliente["Cliente que paga"]
    BANCO["App de su banco<br/>(CoDi)"]
    LIGA["Liga de pago<br/>(CoDi o tarjeta)"]
  end

  WEB -- "cookie httpOnly,<br/>llamadas desde el servidor" --> API
  APP -- "Bearer token<br/>(llavero del teléfono)" --> API
  WA <-- "Cloud API de Meta" --> API

  API["API Cóbrale<br/>NestJS 11"]
  DB[("PostgreSQL<br/>RDS")]
  S3[("S3<br/>logos")]
  PEY["pey<br/>CoDi · QR · ligas"]
  FAC["Facturapi<br/>CFDI 4.0"]
  EXPO["Expo Push"]

  API <--> DB
  API <--> S3
  API -- "API key del negocio" --> PEY
  PEY -- "webhook firmado<br/>(Standard Webhooks)" --> API
  API --> FAC
  API --> EXPO --> APP
  PEY --> BANCO
  PEY --> LIGA
```

| Pieza | Qué hace | Dónde |
|---|---|---|
| API | Reglas de negocio, cobros, webhooks, barrido, facturación, WhatsApp | [backend/](../backend/) |
| Web | Inicio, registro, panel, equipo, ajustes, facturas, demo pública | [front/web/](../front/web/) |
| App móvil | Panel de hoy, nuevo cobro, "Pagado" en vivo, aviso push | [front/mobile/](../front/mobile/) |
| Deploy | Guiones para crear y operar el servidor en AWS | [deploy/aws/](../deploy/aws/) · [deploy-aws.md](deploy-aws.md) |

**Reglas que no se rompen:**
- Ninguna app de front habla con pey.
- El navegador nunca ve el token.
- Nest no sirve pantallas.

## 2. Módulos de la API

Cada módulo de [backend/src/modules](../backend/src/modules) sigue el mismo orden: `controllers/`, `services/`, `entities/`, `dto/`, `policies/` (reglas puras, con prueba unitaria) y `types/`.

```mermaid
flowchart TB
  auth["auth<br/>login · token · guardas de rol"]
  users["users<br/>equipo · topes"]
  invitations["invitations<br/>liga para unirse"]
  businesses["businesses<br/>registro · giro · API key · logo"]
  charges["charges<br/>cobro + intentos push/QR/liga"]
  pey["pey<br/>cliente HTTP de pey"]
  webhooks["webhooks<br/>avisos firmados de pey"]
  sweeper["sweeper<br/>barrido cada 30 s"]
  notifications["notifications<br/>push a la app"]
  reports["reports<br/>hoy · resumen · CSV"]
  invoicing["invoicing<br/>Facturapi · autofactura · global"]
  whatsapp["whatsapp<br/>vincular · webhook de Meta"]
  conversations["conversations<br/>asistente de chat"]
  demo["demo<br/>demo pública"]
  onlineStore["online-store<br/>tienda en línea (solo lectura)"]
  support["support<br/>buzón de ayuda"]
  health["health"]

  auth --> users
  invitations --> users
  charges --> businesses
  charges --> pey
  webhooks --> charges
  sweeper --> charges
  sweeper --> pey
  charges --> notifications
  charges --> invoicing
  whatsapp --> conversations
  demo --> conversations
  conversations --> charges
  reports --> charges
  onlineStore -.-> plugin[("backend del plugin<br/>WooCommerce")]
```

### Tienda en línea y ayuda

- **online-store:** el admin pega un código de solo lectura (`lk_…`) que genera el plugin «CoDi con pey» de WooCommerce. Se guarda cifrado con SecretBox y la API lo usa para pedir al backend del plugin los QR que siguen vigentes (`GET /online-store/qr-vigentes`). Nunca puede crear ni cambiar nada en la tienda, y la tienda nunca recibe datos de Cóbrale. Se activa con `ONLINE_STORE_API_URL`.
- **support:** el buzón de ayuda. Llegan mensajes desde el panel (`POST /support`) y, sin sesión, desde `/ayuda` y el plugin (`POST /public/support`, con límite por IP y trampa para bots). Lo contestan los usuarios de `SUPPORT_TEAM` en `/panel/soporte`; quien escribió ve la respuesta en su pantalla de Ayuda.
- **El asistente de Ayuda vive en la web:** es un guion fijo (sin IA) que se arma con lo que la API ya sabe del negocio: avisos de pago, primer cobro, equipo, WhatsApp, facturación y tienda en línea.

## 3. Un cobro de principio a fin

El caso más común: un push al celular del cliente. Si el webhook de pey no llega, el **barrido** consulta a pey cada 30 segundos y concilia el pago.

```mermaid
sequenceDiagram
  autonumber
  actor V as Vendedor
  participant F as Web / App / WhatsApp
  participant A as API Cóbrale
  participant D as Postgres
  participant P as pey
  actor C as Cliente (app del banco)

  V->>F: monto, celular, concepto (y propina si es restaurante)
  F->>A: POST /charges
  A->>A: valida tope del vendedor y propina según giro
  A->>D: Charge pending + Attempt sending
  A->>P: POST /codi/pn (API key del negocio)
  alt pey acepta
    P-->>A: transactionId
    A->>D: Attempt pending
  else pey rechaza
    A->>D: Attempt failed
  else timeout o red
    A->>D: Attempt unknown (nunca se reintenta solo)
  end
  A-->>F: cobro (la pantalla se actualiza sola)
  P->>C: solicitud de pago CoDi
  C->>P: aprueba
  P->>A: webhook firmado /webhooks/pey/:slug
  A->>P: GET /transaction/:id (confirma estado y monto)
  A->>D: Charge paid · paidVia · claveRastreo
  A-->>F: ✅ Pagado (push a la app, mensaje por WhatsApp)
  opt Respaldo
    Note over A,P: Sin webhook: el barrido consulta pey y concilia
  end
```

**Plan B sin teléfono:** desde el mismo cobro se puede sacar un QR (`POST /charges/:id/qr`) o una liga (`POST /charges/:id/link`). Son nuevos intentos del **mismo** cobro, así que el corte nunca cuenta una venta dos veces.

## 4. Estados del cobro y del intento

Un **cobro** (`Charge`) es una venta. Cada push, QR o liga es un **intento** (`PaymentAttempt`) de esa venta.

```mermaid
stateDiagram-v2
  direction LR
  state "Cobro" as Cobro {
    [*] --> pending
    pending --> paid: un intento se paga
    pending --> expired: vencen todos los intentos
    pending --> cancelled
    paid --> [*]
    expired --> [*]
    cancelled --> [*]
  }
```

```mermaid
stateDiagram-v2
  direction LR
  state "Intento de pago" as Intento {
    [*] --> sending
    sending --> pending: pey lo aceptó
    sending --> failed: pey lo rechazó (no salió nada)
    sending --> unknown: timeout o red (no se reintenta)
    pending --> paid
    pending --> expired
  }
```

## 5. Modelo de datos

Todas las tablas cuelgan de un negocio. Las llaves y secretos (API key y secreto del webhook de pey, llave de Facturapi) se guardan **cifrados** (`*_sealed`) y no se leen por defecto.

```mermaid
erDiagram
  businesses ||--o{ users : "tiene"
  businesses ||--o{ charges : "cobra"
  businesses ||--o{ invitations : "invita"
  businesses ||--o| business_invoicing : "factura con"
  businesses ||--o{ invoices : "emite"
  users ||--o{ charges : "vende"
  users ||--o{ push_tokens : "recibe avisos en"
  users ||--o| whatsapp_accounts : "cobra desde"
  charges ||--o{ payment_attempts : "intentos"
  charges ||--o{ invoices : "factura"
  charges ||--o{ invoice_code_deliveries : "código enviado"

  businesses {
    int id PK
    text name
    text business_type "abarrotes | restaurante"
    text pey_api_key_sealed
    text pey_webhook_secret_sealed
    text webhook_slug
    timestamptz last_webhook_at
    text logo_key
  }
  users {
    int id PK
    int business_id FK
    text username
    text role "admin | seller"
    int max_amount_cents "tope por cobro"
    bool active
  }
  charges {
    int id PK
    int business_id FK
    int seller_id FK
    text payer_phone
    int amount_cents
    int tip_cents
    text concept
    enum status "pending | paid | expired | cancelled"
    enum paid_via "push | qr | link"
    text invoice_code
  }
  payment_attempts {
    int id PK
    int charge_id FK
    enum kind "push | qr | link"
    enum status
    text transaction_id UK
    text qr_string
    text link_url
    text tracking_key
    timestamptz expires_at
  }
  invitations {
    int id PK
    int business_id FK
    text role
    text token_hash
    timestamptz expires_at
  }
  invoices {
    int id PK
    int business_id FK
    int charge_id FK
    text kind "customer | global | credit_note"
    text uuid
    int total_cents
  }
  business_invoicing {
    int business_id PK
    text org_key_sealed
    text tax_id
    numeric tax_rate
  }
  whatsapp_accounts {
    int user_id PK
    text wa_id
  }
  push_tokens {
    text token PK
    int user_id FK
  }
  invoice_code_deliveries {
    int id PK
    int charge_id FK
  }
```

Además hay tablas de apoyo: `webhook_events` (idempotencia de webhooks de pey y Meta), `charge_drafts` (cobro por confirmar en el chat), `whatsapp_link_codes`, `demo_sessions` y `demo_messages`.

## 6. Roles y giros

### Roles

Hay dos roles, y la API los revisa en cada ruta con `@Roles('admin')`. La web y la app además **esconden** lo que el vendedor no puede usar, pero la protección real es la API.

```mermaid
flowchart LR
  subgraph Vendedor["Vendedor (seller)"]
    s1["Cobrar (push, QR, liga)<br/>hasta su tope"]
    s2["Ver solo SUS cobros<br/>y su resumen de hoy"]
    s3["Leer nombre, giro y logo<br/>del negocio"]
    s4["Vincular su WhatsApp<br/>y recibir avisos push"]
  end
  subgraph Admin["Administrador (admin)"]
    a0["Todo lo del vendedor"]
    a1["Ver todos los cobros<br/>y totales por persona"]
    a2["Equipo: invitar, topes,<br/>desactivar"]
    a3["Ajustes del negocio: nombre,<br/>giro, API key, logo, webhook"]
    a4["Facturación y<br/>facturas globales"]
    a5["Conectar con pey"]
  end
```

| Pantalla de la web | Vendedor | Admin |
|---|:---:|:---:|
| Inicio, Cobros, Cobrar | ✅ (solo lo suyo) | ✅ |
| Ajustes → su cuenta y WhatsApp | ✅ | ✅ |
| Ajustes → Negocio y Facturación | — | ✅ |
| Equipo, Facturas, Conectar con pey | — (regresa a Inicio) | ✅ |

### Giros

Cada negocio elige su giro al registrarse. Hoy hay dos. **No hay venta multinivel ni "piramidal"**: las reglas del hackatón (sección 7) la prohíben.

| Giro | Propina | Ejemplo en el formulario |
|---|:---:|---|
| `abarrotes` | No: la API responde **422** si llega una | Despensa · $85.00 |
| `restaurante` | Sí: 10 %, 15 %, 20 % u otra | Mesa 4 · $320.00 |

El giro lo cambia solo el admin, en Ajustes → Negocio. Las tres apps leen el giro en `GET /businesses/me/profile`, que puede consultar cualquier rol.

## 7. Cobrar por WhatsApp

El vendedor vincula su número con un código desde Ajustes. Después cobra escribiendo, igual que en la [demo pública](../front/web/src/app/demo).

```mermaid
sequenceDiagram
  actor V as Vendedor
  participant M as WhatsApp (Meta)
  participant A as API Cóbrale
  participant P as pey

  V->>M: "cobra 150 a 5512345678 corte"
  M->>A: POST /webhooks/whatsapp (firmado)
  A->>A: interpreta el mensaje y guarda un borrador
  A->>M: "¿Cobro $150.00 a 55 1234 5678? Responde sí"
  M->>V: confirmación
  V->>M: "sí"
  M->>A: POST /webhooks/whatsapp
  A->>P: POST /codi/pn
  A->>M: "Listo, le llegó la solicitud"
  P-->>A: webhook: pagado
  A->>M: "✅ Pagado · clave de rastreo"
```

Comandos: `cobra <monto> a <celular> <concepto>`, `qr <monto> <concepto>`, `liga <monto> <concepto>` y `resumen`.

## 8. Facturación

Con Facturapi (hoy en modo de prueba). El negocio sube sus datos fiscales y su certificado en Ajustes → Facturación.

```mermaid
flowchart LR
  pago["Cobro pagado"] --> codigo["Código de factura<br/>en la página del cobro"]
  codigo --> cliente{"¿El cliente<br/>se factura?"}
  cliente -- "sí, en la página pública" --> cfdi["CFDI a su RFC<br/>PDF y XML"]
  cliente -- "no" --> global["Factura global diaria<br/>(00:30, público en general)"]
  cfdi -. "si ya estaba en una global" .-> nc["Nota de crédito"]
```

Los reintentos de facturas fallidas corren cada minuto.

## 9. Infraestructura en AWS

```mermaid
flowchart TB
  internet(("Internet"))
  subgraph AWS["AWS · us-east-2"]
    subgraph EC2["EC2 (Amazon Linux 2023)"]
      caddy["Caddy<br/>HTTPS automático<br/>:80 · :443"]
      apiC["Contenedor API<br/>NestJS"]
      webC["Contenedor web<br/>Next.js"]
    end
    rds[("RDS PostgreSQL<br/>sin acceso público")]
    s3[("S3 cobrale-logos-*<br/>privado, cifrado")]
    ssm["SSM Parameter Store<br/>secretos /cobrale/api/*"]
    runcmd["SSM Run Command<br/>(deploy, sin SSH)"]
  end

  internet -- "<ip>.sslip.io" --> caddy
  internet -- "api.<ip>.sslip.io" --> caddy
  caddy --> webC
  caddy --> apiC
  webC -- "red interna de Docker" --> apiC
  apiC --> rds
  apiC -- "rol de la instancia" --> s3
  ssm -. "al desplegar" .-> apiC
  runcmd -. "desplegar.sh" .-> EC2
```

**Para desplegar,** `deploy/aws/servidor/desplegar.sh`:
1. Baja `main`.
2. Carga los secretos de SSM.
3. Construye las dos imágenes.
4. Reinicia la API, que corre las migraciones pendientes.
5. Reinicia la web.

Paso a paso completo: [deploy-aws.md](deploy-aws.md).

## 10. Decisiones de diseño

- **Cada negocio usa su propia API key de pey.** El dinero llega directo a su cuenta y nadie concentra pagos de terceros (reglas 7.1 y 7.3(c)).
- **Un cobro nunca se reintenta solo.** pey no tiene llave de idempotencia. Si se corta la red, el intento queda `unknown` y se avisa, en vez de arriesgar cobrar dos veces.
- **El webhook no se cree a ciegas.** Antes de marcar un cobro como pagado, la API vuelve a consultar el estado y el monto en pey.
- **Barrido como respaldo.** Un solo proceso a la vez, con advisory lock de Postgres, concilia los cobros cada 30 segundos aunque no llegue ningún webhook.
- **La propina depende del giro y la revisa la API.** Ocultarla en las pantallas es solo comodidad.
- **Los permisos se revisan en la API.** La web y la app esconden lo de admin al vendedor, pero quien protege es la guarda `@Roles`.
