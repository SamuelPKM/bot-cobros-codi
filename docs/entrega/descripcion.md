# Descripción del proyecto

> Máximo 500 palabras. Agrega métricas y testimonios cuando se pruebe con un negocio real.

**Cóbrale: cobra con CoDi escribiendo un mensaje.**

**Video:** https://cobrale-entrega-video.s3.us-east-2.amazonaws.com/PresentacionCobrale.mp4

## El problema

Una barbería, una fonda o un plomero cobran en efectivo o con transferencias que revisan a mano; las terminales cobran comisión y renta. CoDi es gratis e instantáneo, pero cobrar con CoDi todavía no es tan fácil como mandar un mensaje.

## Qué hace

El comerciante escribe por WhatsApp como le escribiría a alguien:

> cobra 150 a 5512345678 corte de pelo

Cóbrale le muestra el cobro, pide un "sí" y manda la solicitud CoDi al celular del cliente. Cuando el cliente la aprueba en la app de su banco, llega "✅ Pagado" con la clave de rastreo.

Sin el teléfono del cliente, `qr 150` da un QR para el mostrador y `liga 150` una liga de pago (CoDi o tarjeta). Si el push no llega, el mismo cobro saca un QR o una liga: nunca se cobra doble.

Lo mismo se hace desde una **web** y una **app móvil**, con el cobro que cambia solo a "Pagado", reportes de 7, 30 o 90 días y descarga en CSV.

El administrador invita a su equipo, pone un tope por cobro y ve los totales por persona; cada vendedor ve solo sus cobros.

Además:
- **QR vigentes:** los QR que todavía se pueden pagar, con cuenta regresiva, por si el cliente regresa.
- **Tienda en línea:** si el negocio vende en WooCommerce con nuestro plugin «CoDi con pey», ve en Cóbrale los QR de sus pedidos (conexión de solo lectura).
- **Facturación:** el cliente se autofactura con un código y lo demás entra en la factura global.
- **Ayuda sin IA:** un asistente con botones revisa la configuración real del negocio y guía paso a paso. Si no se resuelve, un buzón lo contesta una persona.

**Cada negocio usa su propia API key de pey**, guardada cifrada: el dinero llega directo a su cuenta y nadie más lo concentra.

## Cómo usa el API de pey

- **Push CoDi** (`POST /codi/pn`) para cobrar al celular del cliente.
- **QR CoDi** (`POST /codi/qr`), dibujado con el `qrString` tal cual y con 15 minutos de vigencia.
- **Ligas de pago** (`POST /payment-link/create`) sin teléfono, con CoDi o tarjeta.
- **Webhooks firmados** (Standard Webhooks), una URL por negocio, para avisar del pago al momento. Un asistente comprueba que de verdad lleguen.
- **Consulta de transacciones, QR y ligas** (`GET /transaction/{id}`, `GET /transaction/codi/qr/{id}`, `GET /payment-link/{id}`) para confirmar cada pago y su monto antes de avisar, y un barrido que concilia cada minuto si un webhook no llega.

Como el API no tiene llave de idempotencia, un cobro nunca se reintenta solo: si se corta la conexión, Cóbrale avisa antes que arriesgarse a cobrar dos veces.

## Por qué importa

El comerciante no instala nada: usa el chat de todos los días. El dinero llega al momento y sin comisión.

## Demo

- Web: https://18-226-109-208.sslip.io (demo de chat sin cuenta en `/demo`, cobros reales de hasta $1.00).
