# Cóbrale

Cobra con CoDi a través de [pey](https://docs.pey.mx): push al celular del cliente, QR de respaldo y liga de pago. Funciona desde la **web**, la **app móvil** y **WhatsApp**. Cada negocio usa **su propia API key de pey**: el dinero llega directo a su cuenta.

No es un producto oficial de pey ni de Banco de México.

- **Web:** https://18-226-109-208.sslip.io (demo pública en `/demo`)
- **API:** https://api.18-226-109-208.sslip.io

## Qué hace

- **Cobrar de tres formas:** push CoDi al celular, QR para el mostrador o liga de pago (CoDi o tarjeta). Si el push no llega, el mismo cobro saca un QR o una liga.
- **"Pagado" al momento:** con el webhook firmado de pey, más un barrido cada 30 s por si el webhook no llega. Avisa en la web, en la app (notificación push) y por WhatsApp.
- **Cobrar por chat:** `cobra 150 a 5512345678 corte` desde el WhatsApp del vendedor, con confirmación antes de mandar.
- **Equipo con roles:** el admin invita vendedores con una liga y les pone un tope por cobro. Cada vendedor ve solo sus cobros.
- **Giro del negocio:** abarrotes o restaurante. Solo los restaurantes cobran propina.
- **Reportes:** resumen de hoy, totales por persona y descarga en CSV.
- **Facturación (Facturapi):**
  - el cliente se autofactura con un código;
  - factura global diaria;
  - notas de crédito.

## Cómo está armado

```mermaid
flowchart LR
  WEB["Web<br/>Next.js"] --> API
  APP["App móvil<br/>Expo"] --> API
  WA["WhatsApp"] <--> API
  API["API<br/>NestJS"] <--> DB[("PostgreSQL")]
  API -- "API key del negocio" --> PEY["pey (CoDi)"]
  PEY -- "webhook firmado" --> API
  API --> FAC["Facturapi"]
```

Más diagramas en **[docs/arquitectura.md](docs/arquitectura.md)**:
- vista general;
- módulos de la API;
- el viaje de un cobro;
- estados del cobro;
- modelo de datos;
- roles y giros;
- WhatsApp;
- facturación;
- infraestructura en AWS;
- decisiones de diseño.

## Roles

| | Vendedor | Admin |
|---|:---:|:---:|
| Cobrar (hasta su tope) | ✅ | ✅ |
| Ver cobros | Solo los suyos | Todos, con totales por persona |
| Vincular WhatsApp y recibir avisos | ✅ | ✅ |
| Equipo, ajustes del negocio, giro, facturación, conectar con pey | — | ✅ |

La API revisa cada permiso. La web y la app además esconden al vendedor lo que no puede usar.

## Monorepo

| Carpeta | Qué es |
|---|---|
| [backend/](backend/) | API en NestJS 11 + TypeORM + PostgreSQL. Ver [backend/README.md](backend/README.md) |
| [front/web/](front/web/) | Web en Next.js 16 (App Router). Ver [front/web/README.md](front/web/README.md) |
| [front/mobile/](front/mobile/) | App en Expo SDK 58. Ver [front/mobile/README.md](front/mobile/README.md) |
| [deploy/aws/](deploy/aws/) | Guiones para crear y operar el servidor en AWS |
| [docs/](docs/) | Arquitectura, deploy y documentos de entrega del hackatón |

## Arranque rápido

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

## Pruebas

| Proyecto | Comandos |
|---|---|
| backend | `npm test` (unitarias) · `npm run test:e2e` (contra Postgres real, base `cobrale_test`) |
| front/web | `npm test` (vitest) · `npx tsc --noEmit` · `npm run lint` |
| front/mobile | `npm test` (jest) · `npm run typecheck` · `npm run lint` |

## Deploy

Una instancia EC2 con la API y la web en Docker detrás de Caddy (HTTPS automático), Postgres en RDS, logos en S3 y secretos en SSM. Para actualizar el servidor, `deploy/aws/servidor/desplegar.sh` baja `main`, construye, corre las migraciones y reinicia.

Paso a paso y primer cobro real de $0.01: [docs/deploy-aws.md](docs/deploy-aws.md).

## Documentación

- [Arquitectura y diagramas](docs/arquitectura.md)
- [Deploy en AWS](docs/deploy-aws.md)
- [API de facturación pública](backend/docs/api-facturacion-publica.md)
- Entrega del hackatón:
  - [descripción](docs/entrega/descripcion.md)
  - [instrucciones de prueba](docs/entrega/instrucciones-de-prueba.md)
  - [declaración de componentes](docs/entrega/declaracion-componentes.md)
