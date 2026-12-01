# API pública de facturación (para el portal del cliente)

Esta API deja que un portal externo reciba el **código de facturación** que
imprime o manda Cóbrale en cada compra pagada, y con él timbre la factura (CFDI
4.0) del cliente. No necesita sesión ni llaves: el portal solo llama a estos
endpoints. Todas las respuestas son JSON (salvo PDF y XML).

Base: `https://<api-de-cobrale>` (en los ejemplos, `$API`).

## Flujo

1. El cliente escribe su código (8 caracteres, por ejemplo `ABCD-2345`).
2. `GET /public/invoicing/:code` confirma la compra y dice si ya tiene factura.
3. El portal pide los datos fiscales. Para mostrar solo opciones válidas usa
   `GET /public/invoicing/catalogs` (ver "Regímenes y usos compatibles").
4. `POST /public/invoicing/:code` timbra la factura y la manda al correo del
   cliente.
5. El portal ofrece las descargas: `GET /public/invoicing/:code/pdf` y `/xml`.

El código se normaliza: no importan mayúsculas, espacios ni guiones, y se
corrigen las confusiones típicas (`O` = `0`, `I` y `L` = `1`). El portal puede
mandarlo como lo escriba la persona.

## GET /public/invoicing/catalogs

```bash
curl -s "$API/public/invoicing/catalogs"
```

```json
{
  "taxSystems": [
    { "code": "601", "name": "General de Ley Personas Morales", "persona": "moral" },
    { "code": "612", "name": "Personas Físicas con Actividades Empresariales y Profesionales", "persona": "fisica" },
    { "code": "626", "name": "Régimen Simplificado de Confianza (RESICO)", "persona": "ambas" }
  ],
  "uses": [
    { "code": "G03", "name": "Gastos en general", "taxSystems": ["601", "603", "606", "612", "620", "621", "622", "623", "624", "625", "626"] },
    { "code": "D01", "name": "Honorarios médicos, dentales y gastos hospitalarios", "taxSystems": ["605", "606", "607", "608", "611", "612", "614", "615", "625"] }
  ]
}
```

(Ejemplo recortado: la respuesta trae todos los regímenes y usos.)

## GET /public/invoicing/:code

```bash
curl -s "$API/public/invoicing/abcd-2345"
```

```json
{
  "purchase": {
    "code": "ABCD2345",
    "business": { "name": "Tacos Ana" },
    "date": "2026-11-28T20:30:00.000Z",
    "concept": "Tacos al pastor",
    "subtotal": 150,
    "status": "available",
    "invoice": null
  }
}
```

- `subtotal` va en pesos y **no incluye propina**: es lo que se factura.
- `status`: `available` (se puede facturar), `invoiced` (ya tiene factura) o `expired` (ya pasó el plazo para pedirla). Una compra que ya va en la factura global del día se ve `available` dentro del plazo (hasta 3 meses después de la compra, contando el mismo día; fechas de la Ciudad de México) y `expired` después. Los estados internos (reserva, nota de crédito emitida) no se exponen: se ven `available`.
- Con `status: "invoiced"`, `invoice` trae la factura:

```json
"invoice": {
  "uuid": "39c85a3f-275b-4341-b259-e8971d9f8a94",
  "total": 150,
  "issuedAt": "2026-11-29T18:00:00.000Z",
  "pdfUrl": "/public/invoicing/ABCD2345/pdf",
  "xmlUrl": "/public/invoicing/ABCD2345/xml"
}
```

- Mientras se está generando la factura, `status` sigue en `available`.
- No se devuelven datos personales (celular de quien pagó, vendedor, etc.).

## POST /public/invoicing/:code

```bash
curl -s -X POST "$API/public/invoicing/abcd-2345" \
  -H "Content-Type: application/json" \
  -d '{
    "legalName": "Ana Pérez López",
    "taxId": "PELA800101AB1",
    "taxSystem": "612",
    "zip": "44940",
    "email": "ana@example.com",
    "use": "G03"
  }'
```

Respuesta `201`:

```json
{
  "invoice": {
    "uuid": "39c85a3f-275b-4341-b259-e8971d9f8a94",
    "total": 150,
    "issuedAt": "2026-11-29T18:00:00.000Z",
    "pdfUrl": "/public/invoicing/ABCD2345/pdf",
    "xmlUrl": "/public/invoicing/ABCD2345/xml"
  }
}
```

La factura sale con forma de pago `03` (transferencia), método `PUE`, un solo
concepto con el IVA del negocio incluido, y Cóbrale pide a Facturapi que la
mande por correo al `email` (si el correo falla, la factura igual se entrega).

| Campo       | Regla |
|-------------|-------|
| `legalName` | 1 a 254 caracteres. Nombre o razón social como en la constancia fiscal. |
| `taxId`     | RFC: 12 caracteres (persona moral) o 13 (física). Se acepta en minúsculas. |
| `taxSystem` | Código de `catalogs.taxSystems`, compatible con el tipo de persona del RFC. |
| `zip`       | 5 dígitos. Domicilio fiscal. |
| `email`     | Correo válido. |
| `use`       | Código de `catalogs.uses`, compatible con el `taxSystem`. |

Un campo de más en el cuerpo responde `400`.

## Errores

Todos traen `message` en español, listo para mostrarse a la persona.

| Código | Cuándo | `message` |
|--------|--------|-----------|
| 404 | Código inexistente, mal formado o de una compra no pagada (no se revela cuál). | `No encontramos una compra con ese código.` |
| 422 | Un dato no pasa la validación (incluye `field` con el campo a corregir: `legalName`, `taxId`, `taxSystem`, `zip`, `email`, `use`). | Texto claro, p. ej. `El código postal debe tener 5 dígitos.` |
| 422 | RFC genérico (`XAXX010101000`, `XEXX010101000`). | `Para factura a público en general no necesitas pedirla.` |
| 422 | El SAT/Facturapi rechaza los datos (el RFC no coincide con el nombre, régimen o uso inválido, etc.). La compra queda disponible para corregir y reintentar. | El mensaje de Facturapi, en español. |
| 409 | La compra ya tiene factura. Trae `invoice` con la factura existente. | `Esta compra ya tiene factura.` |
| 409 | Otra petición la está generando. Reintentar en unos segundos. | `Estamos generando tu factura, intenta en un momento.` |
| 409 | La compra va en la factura global del día y esa global todavía se está generando. | `Estamos cerrando la factura del día. Intenta de nuevo en unos minutos.` |
| 422 | La compra va en la factura global y ya pasó el plazo (3 meses desde la compra). | `Ya pasó el plazo para facturar esta compra. Pide tu factura directamente al negocio.` |
| 429 | Demasiados intentos (ver "Límites"). | `Demasiados intentos. Espera unos minutos e inténtalo de nuevo.` |
| 503 | El negocio aún no activa su facturación. | `Este negocio todavía no puede facturar. Pídele que active la facturación.` |
| 503 | Facturapi no respondió o falló. Se puede reintentar sin riesgo de duplicar. | `No pudimos generar tu factura por ahora. Intenta de nuevo en unos minutos.` |
| 503 | La factura quedó pendiente de confirmar. Reintentar más tarde. | `Tu factura está en proceso. Intenta más tarde.` |

Ejemplo `422`:

```json
{
  "statusCode": 422,
  "message": "Ese uso de CFDI no está permitido para tu régimen fiscal. Elige otro de la lista.",
  "field": "use"
}
```

Ejemplo `409` (ya facturada):

```json
{
  "statusCode": 409,
  "message": "Esta compra ya tiene factura.",
  "invoice": { "uuid": "…", "total": 150, "issuedAt": "…", "pdfUrl": "…", "xmlUrl": "…" }
}
```

Los reintentos son seguros: cada compra se factura una sola vez (Cóbrale usa
una clave de idempotencia por compra y concilia con Facturapi si una respuesta
se pierde).

## Compras que ya van en la factura global

Si la compra ya quedó en la factura global del día, el mismo `POST` funciona
dentro del plazo: Cóbrale valida al cliente en Facturapi (si sus datos no
coinciden con el SAT responde `422` con el mensaje y no toca la global),
emite una **nota de crédito** a público en general que disminuye la global
(relación `01`) y luego timbra la **factura del cliente**. La respuesta es la
misma (`201` con `invoice`). Si la nota sale y la factura falla de forma
temporal, responde `503`: Cóbrale la reintenta sola cada minuto con los mismos
datos y, si el cliente reintenta con el mismo código, solo se timbra la factura
(nunca otra nota). Si el cliente nunca la completa, a los 3 días de la nota la
venta vuelve a la siguiente factura global.

## GET /public/invoicing/:code/pdf y /xml

```bash
curl -s -OJ "$API/public/invoicing/abcd-2345/pdf"
```

Devuelve el archivo con `Content-Type` (`application/pdf` o `application/xml`) y
`Content-Disposition: attachment; filename="factura-<uuid>.pdf"` (o `.xml`).
Si la compra no está facturada o el código no existe: `404` con el mensaje
genérico. Si Facturapi no responde: `503`.

Las rutas `pdfUrl` y `xmlUrl` de las respuestas son relativas a la base de la
API.

## Regímenes y usos compatibles

El SAT solo permite ciertos usos de CFDI según el régimen del cliente, y ciertos
regímenes según sea persona física o moral. `GET /public/invoicing/catalogs`
trae todo para armar el formulario sin errores:

1. El cliente escribe su RFC. Si tiene **13** caracteres es persona **física**;
   si tiene **12**, **moral**.
2. Muestra los `taxSystems` cuyo `persona` sea el del RFC o `ambas`.
3. Con el régimen elegido, muestra los `uses` cuyo arreglo `taxSystems` incluya
   ese código.

La API valida lo mismo, así que si el portal filtra así, el `422` por
compatibilidad no debería aparecer. Los catálogos son una foto del catálogo del
SAT (CFDI 4.0) y cambian solo cuando se actualiza Cóbrale; se pueden guardar en
caché (la respuesta trae `Cache-Control: public, max-age=3600`).

## Límites

- `GET`: 30 por IP cada 10 minutos (catálogos, consulta, PDF y XML juntos).
- `POST`: 10 por IP cada 10 minutos.
- Además, **5 intentos fallidos sobre el mismo código** cada 10 minutos lo
  bloquean temporalmente (aunque cambie la IP). Un timbrado exitoso lo libera.
- Al pasarse: `429` con el mensaje de la tabla de errores y el header
  `Retry-After`.

Si el portal llama desde su servidor, debe reenviar la IP del visitante como
indique el equipo de Cóbrale (header `X-Cobrale-Client-Ip` con el secreto
compartido); si no, todos los visitantes comparten el mismo límite.

## CORS

Para llamar desde el navegador, el origen del portal debe estar en la variable
`PUBLIC_INVOICING_ORIGINS` de la API (lista separada por comas, p. ej.
`https://facturas.mi-negocio.com`). Esos orígenes pueden usar únicamente
`/public/invoicing/*` con `GET` y `POST` (header `Content-Type`); el resto de la
API no se abre. Si el portal llama desde su servidor, no necesita CORS.

## Privacidad

El RFC, el nombre y el correo del cliente solo viajan a Facturapi para timbrar y
se guardan en la factura del negocio; no se escriben en los registros (logs) de
la API.
