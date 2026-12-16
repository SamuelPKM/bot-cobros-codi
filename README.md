<h1 align="center">Cóbrale</h1>

<p align="center"><strong>Cobra con CoDi escribiendo un mensaje.</strong><br>
Push al celular, QR o liga de pago desde WhatsApp, la web o la app. El dinero llega directo a la cuenta del negocio, sin terminal y sin comisión.</p>

<p align="center">
  <a href="https://cobrale-entrega-video.s3.us-east-2.amazonaws.com/PresentacionCobrale.mp4">Video</a> ·
  <a href="https://18-226-109-208.sslip.io">Sitio en producción</a> ·
  <a href="https://18-226-109-208.sslip.io/demo">Demo sin cuenta</a> ·
  <a href="docs/entrega/presentacion-cobrale.pdf">Presentación (PDF)</a> ·
  <a href="docs/entrega/documentacion-cobrale.pdf">Documentación (PDF)</a> ·
  <a href="docs/entrega/instrucciones-de-prueba.md">Cómo probarlo</a> ·
  <a href="https://github.com/SamuelPKM/pey-codi-woocommerce">Plugin de WooCommerce</a> ·
  <a href="https://3-132-229-176.sslip.io/tienda/">Tienda de prueba</a>
</p>

<p align="center">
  <img src="docs/entrega/presentacion/img/whatsapp-cobro.png" alt="Chat de WhatsApp: cobra 150 a 5512345678 corte de pelo, confirmación y ✅ Pagado" width="230">
  &nbsp;
  <img src="docs/entrega/presentacion/img/app-cobro-qr.png" alt="App móvil: cobro con QR esperando el pago" width="230">
</p>

> Proyecto para el **Hackatón México 2026** (CoDi con la API de pey). No es un producto oficial de pey ni de Banco de México.

---

## En 30 segundos

| | |
|---|---|
| **Problema** | Una barbería, una fonda o un plomero cobran en efectivo o con transferencias que revisan a mano. Las terminales cobran comisión y renta. CoDi es gratis e instantáneo, pero no había una forma sencilla de cobrar con él. |
| **Solución** | El comerciante escribe `cobra 150 a 5512345678 corte` en WhatsApp (o lo hace en la web o la app). Al cliente le llega la solicitud a la app de su banco, la aprueba y el comerciante recibe **✅ Pagado** con la clave de rastreo. |
| **Por qué gana el negocio** | Sin terminal, sin comisión por venta, sin instalar nada: usa el chat de todos los días. Su equipo cobra con un tope y él ve todo. |
| **Cómo usa pey** | Push CoDi, QR y ligas de pago; webhooks firmados con una URL por negocio; confirmación de cada pago contra el API. **Cada negocio usa su propia API key**: Cóbrale nunca toca el dinero. |
| **Estado** | En producción en AWS, probado con cobros reales. Web, app móvil, bot de WhatsApp, facturación y un plugin para tiendas en línea. Más de 1,000 pruebas automáticas. |

---

## 1. El problema

Los pequeños negocios y los oficios viven de cobros chicos y frecuentes. Hoy tienen tres opciones y ninguna es buena:

| Opción | Qué le cuesta al negocio |
|---|---|
| **Efectivo** | Riesgo, cambio, y no queda registro. |
| **Transferencia** | Pasar la CLABE, esperar y revisar el banco a mano para saber si ya pagaron. |
| **Terminal de tarjeta** | Comisión en cada venta, renta o compra del aparato, y el dinero tarda días. |

**CoDi** (de Banco de México) ya resuelve el pago: es gratis, llega al instante y el cliente lo aprueba en la app de su banco. Lo que faltaba es la herramienta para **cobrar** con CoDi tan fácil como mandar un mensaje. Las nuevas reglas nacionales de CoDi entran en vigor el 14 de diciembre de 2026: es el momento de llevarlo a los negocios.

## 2. La solución

### Cómo cobra un comerciante

```mermaid
sequenceDiagram
  actor C as Comerciante
  participant B as Cóbrale
  participant P as pey (CoDi)
  actor K as Cliente
  C->>B: "cobra 150 a 5512345678 corte"
  B-->>C: "¿Mando $150.00 al 55 1234 5678? sí / no"
  C->>B: "sí"
  B->>P: solicitud CoDi (API key del negocio)
  P->>K: notificación en la app de su banco
  K->>P: aprueba el pago
  P-->>B: webhook firmado
  B->>P: confirma el pago y el monto
  B-->>C: "✅ Pagado · clave de rastreo"
```

### Qué incluye

| Función | Para qué |
|---|---|
| **Cobrar por WhatsApp** | `cobra 150 a 5512345678 corte`, `qr 150`, `liga 150`, `resumen`. Siempre pide un "sí" antes de mandar. |
| **Tres formas de cobrar, un solo cobro** | Push al celular, QR para el mostrador o liga de pago (CoDi o tarjeta). Si el push no llega, el mismo cobro saca un QR o una liga: **nunca se cobra doble**. |
| **"Pagado" al momento** | En la web, la app (notificación push) y WhatsApp, en cuanto pey confirma. |
| **Web y app móvil** | Panel con lo cobrado hoy y en 7, 30 o 90 días, cómo te pagan, hora pico y CSV para el contador. App en Expo con modo oscuro. |
| **Equipo con roles** | El dueño invita vendedores con una liga y les pone un tope por cobro. Cada quien ve solo sus cobros y no ve las cuentas del negocio. |
| **QR vigentes** | Los QR que todavía se pueden pagar, con cuenta regresiva, por si el cliente regresa. |
| **Facturación** | El cliente se autofactura con el código de su cobro (se lo mandas por WhatsApp o correo); lo demás entra en la factura global diaria, con notas de crédito. |
| **Tienda en línea** | Nuestro plugin [«CoDi con pey» para WooCommerce](https://github.com/SamuelPKM/pey-codi-woocommerce) cobra en la tienda, y Cóbrale muestra esos QR con una conexión de solo lectura. |
| **Alta guiada** | Un asistente conecta la cuenta de pey y comprueba que los avisos de pago de verdad lleguen. |
| **Ayuda sin IA** | Un asistente con botones revisa la configuración real del negocio y dice el siguiente paso. Si no se resuelve, un buzón lo contesta una persona. |

<p align="center">
  <img src="docs/entrega/presentacion/img/qr-vigentes.jpg" alt="Panel: QR vigentes con cuenta regresiva" width="49%">
  <img src="docs/entrega/presentacion/img/ayuda.jpg" alt="Panel: asistente de ayuda sin IA y buzón" width="49%">
</p>

## 3. Modelo de negocio

### Propuesta de valor

- **Para el comerciante:** cobrar sin terminal y sin comisión por venta, con el dinero en su cuenta al instante y un registro automático de cada cobro. Si sabe usar WhatsApp, sabe usar Cóbrale.
- **Para pey:** Cóbrale lleva negocios no técnicos a su API. Cada negocio abre su propia cuenta y API key de pey: somos un canal de adopción, no un intermediario que compite con su panel.
- **Para el cliente que paga:** paga desde la app de su banco, ve el nombre del negocio y el concepto, y no comparte datos de tarjeta.

### Cómo gana dinero (propuesta)

Cóbrale **no cobra comisión sobre las ventas** (sería ir contra la razón de usar CoDi). Gana con una suscripción mensual por negocio:

| Plan | Para quién | Incluye |
|---|---|---|
| **Gratis** | Quien cobra solo | Cobros ilimitados por push, QR y liga; WhatsApp; resumen del día |
| **Negocio** | Negocios con equipo | Vendedores con tope, reportes de 7 a 90 días, QR vigentes, CSV, tienda en línea, app móvil |
| **Facturación** | Quien emite CFDI | Autofactura del cliente y factura global; el timbrado se cobra a costo |

> Los precios se definirán con los primeros negocios piloto. Hoy el servicio no cobra nada.

### Por qué es un buen negocio

- **No tocamos el dinero.** Los pagos van del banco del cliente a la cuenta de pey del negocio. Cóbrale no es agregador de pagos, no concentra fondos y no asume ese riesgo regulatorio.
- **Costo marginal bajo.** Un servidor pequeño atiende a muchos negocios: hoy toda la plataforma corre por unos 35 USD al mes en AWS.
- **Canales de adquisición:** WhatsApp, recomendación entre comercios del mismo giro (barberías, fondas, tianguis, oficios), el plugin de WooCommerce para quien vende en línea, y alianza con pey.
- **Retención:** el negocio deja ahí su historial de cobros, su equipo y su facturación.

### Frente a las alternativas

| | Terminal de tarjeta | Transferencia SPEI | Cóbrale + CoDi |
|---|:---:|:---:|:---:|
| Comisión por venta | Sí | No | **No** |
| Aparato | Sí | No | **No** |
| Confirmación automática del pago | Sí | No | **Sí** |
| Dinero disponible | Días | Al instante | **Al instante** |
| Cobrar a distancia (por mensaje) | No | Manual | **Sí** |
| Equipo con topes y reportes | Limitado | No | **Sí** |

## 4. Cómo usa el API de pey

| Endpoint de pey | Para qué |
|---|---|
| `POST /codi/pn` | Push CoDi al celular del cliente |
| `POST /codi/qr` | QR para el mostrador, con 15 minutos de vigencia; se dibuja con el `qrString` tal cual |
| `POST /payment-link/create` | Liga de pago sin teléfono (CoDi o tarjeta), con regreso a nuestra web |
| `GET /transaction/{id}`, `GET /transaction/codi/qr/{id}`, `GET /payment-link/{id}` | Confirmar cada pago y su monto antes de avisar, y conciliar si un webhook no llega |
| `GET /transaction/api-key` | Verificar la API key de cada negocio al registrarlo |
| **Webhooks** (Standard Webhooks) | Una URL por negocio, con firma HMAC sobre el cuerpo crudo y anti-replay de 5 minutos |

**Reglas que cuidamos:**
- **Cada negocio, su API key.** Se verifica con pey, se guarda cifrada (AES-256-GCM) y solo se usa para sus cobros. El dinero llega al titular de las credenciales.
- **Sin cobros dobles.** El API no tiene llave de idempotencia, así que un cobro nunca se reintenta solo. Si se corta la red, Cóbrale lo dice en lugar de arriesgarse.
- **Nada se marca pagado por un aviso.** El webhook solo dice "revisa este"; el pago se confirma con el API. Un barrido pregunta a pey cada minuto por lo pendiente.
- **Sin cobros no solicitados.** Cada push requiere confirmación del comerciante, hay un límite por celular, y la demo pública no manda push.

## 5. Arquitectura

```mermaid
flowchart LR
  WA["WhatsApp<br/>(Meta Cloud API)"] <--> API
  WEB["Web<br/>Next.js 16"] --> API
  APP["App móvil<br/>Expo"] --> API
  API["API<br/>NestJS 11"] <--> DB[("PostgreSQL<br/>RDS")]
  API -- "API key del negocio" --> PEY["pey · CoDi"]
  PEY -- "webhook firmado" --> API
  API --> FAC["Facturapi<br/>(CFDI)"]
  API -. "solo lectura" .-> WOO["Backend del plugin<br/>WooCommerce"]
```

| Capa | Tecnología |
|---|---|
| API | NestJS 11, TypeORM, PostgreSQL, JWT, Throttler, Helmet |
| Web | Next.js 16 (App Router, Server Components y Server Actions), Tailwind; el navegador nunca ve el token |
| App | Expo SDK 58 (React Native), notificaciones push con Expo |
| Mensajería | WhatsApp Cloud API (Meta) y un motor de conversación compartido con la demo |
| Facturación | Facturapi: autofactura, factura global y notas de crédito |
| Infraestructura | AWS: EC2 con Docker y Caddy (HTTPS automático), RDS Postgres, S3 (logos), SSM Parameter Store (secretos), SES (correo) |

Diagramas completos (módulos, viaje de un cobro, estados, datos, roles, WhatsApp, facturación, AWS y decisiones de diseño): **[docs/arquitectura.md](docs/arquitectura.md)**.

### Seguridad

- Contraseñas con hash; sesión en cookie `httpOnly`; la web llama a la API solo desde el servidor.
- Credenciales de pey y secretos de webhook cifrados en reposo; nunca salen de la API.
- Cerrado por defecto: toda ruta pide sesión salvo las marcadas como públicas; cada permiso se revisa en la API, no solo en pantalla.
- Límites por IP y por usuario (login, demo, buzón público, push por celular).
- Aviso de privacidad y declaración de componentes de terceros.

### Calidad

| Proyecto | Pruebas automáticas | Comandos |
|---|---|---|
| API | ~350 unitarias y ~400 de punta a punta contra Postgres real | `npm test` · `npm run test:e2e` |
| Web | ~300 (Vitest + Testing Library) | `npm test` · `npm run typecheck` · `npm run lint` |
| App móvil | ~200 (Jest) | `npm test` · `npm run typecheck` · `npm run lint` |

## 6. Estado y siguientes pasos

**Hoy, en producción:**
- Web, API y demo pública en AWS: https://18-226-109-208.sslip.io
- Cobros reales con la API productiva de pey (probados con $0.01): push, QR y liga.
- App móvil, bot de WhatsApp, facturación y plugin de WooCommerce con su tienda de prueba.

**Siguientes pasos:**
1. Piloto con 3 a 5 negocios reales (barbería, fonda, tienda) para medir uso y fijar precios.
2. Dominio propio y salida de SES a producción para mandar correos a cualquier cliente.
3. Número de WhatsApp verificado como cuenta de empresa.
4. Plugin para Shopify y cobro recurrente (mensualidades).
5. Varias sucursales por negocio y reportes por sucursal.

## 7. Pruébalo

- **Video de presentación:** https://cobrale-entrega-video.s3.us-east-2.amazonaws.com/PresentacionCobrale.mp4
- **Demo de chat sin cuenta:** https://18-226-109-208.sslip.io/demo (QR y liga reales de hasta $1.00).
- **Panel con cuenta de prueba y paso a paso:** [docs/entrega/instrucciones-de-prueba.md](docs/entrega/instrucciones-de-prueba.md).
- **Tienda WooCommerce con el plugin:** https://3-132-229-176.sslip.io/tienda/ (pedidos reales desde $5 MXN, pago con QR CoDi).
- **Registra tu negocio** con la API key de tu propia cuenta de pey: tus cobros llegan a tu cuenta.

---

## Para desarrolladores

### Monorepo

| Carpeta | Qué es |
|---|---|
| [backend/](backend/) | API en NestJS 11 + TypeORM + PostgreSQL ([README](backend/README.md)) |
| [front/web/](front/web/) | Web en Next.js 16 ([README](front/web/README.md)) |
| [front/mobile/](front/mobile/) | App en Expo SDK 58 ([README](front/mobile/README.md)) |
| [deploy/aws/](deploy/aws/) | Guiones para crear, actualizar y borrar el servidor en AWS |
| [docs/](docs/) | Arquitectura, deploy y documentos de entrega |

### Arranque local

API (puerto 3000), con Postgres en Docker:

```bash
cd backend
npm install
npm run db:up
cp .env.example .env
npm run migration:run
npm run start:dev
```

Web (puerto 3001), en otra terminal:

```bash
cd front/web
npm install
cp .env.example .env.local
npm run dev
```

App móvil (Expo Go, Node 22.13+): ver [front/mobile/README.md](front/mobile/README.md). Para usarla con la API de producción, pon `EXPO_PUBLIC_API_URL` en su `.env`.

### Roles

| | Vendedor | Admin |
|---|:---:|:---:|
| Cobrar (hasta su tope) | ✅ | ✅ |
| Ver cobros | Solo los suyos | Todos, con totales por persona |
| Vincular WhatsApp y recibir avisos | ✅ | ✅ |
| QR vigentes | Solo los suyos | Todos, y los de la tienda en línea |
| Ayuda y buzón | ✅ | ✅ |
| Equipo, ajustes, giro, facturación, conectar pey, tienda en línea | — | ✅ |

### Deploy

Una instancia EC2 con la API y la web en Docker detrás de Caddy, Postgres en RDS, logos en S3, correo con SES y secretos en SSM. `deploy/aws/servidor/desplegar.sh` baja `main`, construye, corre las migraciones y reinicia. Paso a paso y primer cobro real de $0.01: [docs/deploy-aws.md](docs/deploy-aws.md).

### Documentación

- [Arquitectura y diagramas](docs/arquitectura.md) · [Deploy en AWS](docs/deploy-aws.md) · [API de facturación pública](backend/docs/api-facturacion-publica.md)
- Entrega: [descripción](docs/entrega/descripcion.md) · [instrucciones de prueba](docs/entrega/instrucciones-de-prueba.md) · [declaración de componentes](docs/entrega/declaracion-componentes.md) · [presentación (PDF)](docs/entrega/presentacion-cobrale.pdf) · [esta documentación en PDF](docs/entrega/documentacion-cobrale.pdf) · [video](https://cobrale-entrega-video.s3.us-east-2.amazonaws.com/PresentacionCobrale.mp4) · [guion del video](docs/entrega/guion-video.md)

## Equipo

Contribuciones en GitHub: **CarlosDiaz** · **RobertoTorres04** · **RobertoBreo04** · **Samuel R. Andrade** ([SamuelPKM](https://github.com/SamuelPKM))

Construido del 13 de noviembre al 15 de diciembre de 2026. Parte del código, del diseño y de la documentación se hizo con ayuda de un asistente de IA; ver la [declaración de componentes](docs/entrega/declaracion-componentes.md).
