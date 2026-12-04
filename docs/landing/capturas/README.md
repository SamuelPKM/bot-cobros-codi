# Capturas para la landing

Todas usan **datos de ejemplo**: "Barbería El Faro", Ana Ramírez, Luis Herrera, Karla Méndez,
los teléfonos, montos, códigos y claves de rastreo son inventados. No hay negocio real detrás.

## Panel web (pantallas reales de `front/web`)

Se tomaron del panel real (build del PR #4) conectado a una API falsa con datos de ejemplo,
a 2× (escritorio, 1440×900) y 3× (celular, 390×844).

| Archivo | Qué muestra |
| --- | --- |
| `panel-inicio.png` | Inicio: cobrado hoy, últimos 7 días, ticket promedio, gráfico por día, cómo te pagan, últimos cobros y equipo de hoy |
| `panel-inicio-celular.png` | El mismo inicio en celular |
| `panel-cobros.png` | Lista de cobros con estados (pagado, pendiente, vencido) |
| `panel-cobro-detalle.png` | Un cobro pagado con propina, intentos y el código de factura |
| `panel-equipo.png` | Equipo: roles, topes por vendedor e invitación con liga |

## Chat de WhatsApp (recreación con los textos reales del bot)

No hay número de prueba conectado, así que el chat es una recreación en HTML de la pantalla de
WhatsApp. **Los mensajes del bot son los textos reales** de
`backend/src/modules/conversations/policies/conversation-texts.ts` (vigencias reales: push
6 minutos, QR 15 minutos). Celular a 3× (390×844).

| Archivo | Conversación |
| --- | --- |
| `whatsapp-cobro.png` | `cobra 150 a 5512345678 corte de pelo` → confirmación → enviado → "Pagado" con clave de rastreo |
| `whatsapp-qr.png` | Plan B: el push no se paga y el vendedor pide `qr 250 corte y barba`; llega el QR y luego "Pagado" |
| `whatsapp-resumen.png` | `resumen`: lo cobrado hoy, pendientes, vencidos y desglose por persona |

El QR es de ejemplo: no cobra nada si se escanea.

## App móvil (pantallas reales de `front/mobile`)

La app se compiló para navegador (Expo web) en una copia temporal, con la misma API de ejemplo,
y se capturó a 3× en tamaño de celular (390×844). Las pantallas son las de la app; solo se
quitaron, en esa copia, las notificaciones y el almacén seguro, que no existen en el navegador.
No tienen la barra de estado del teléfono: agrégala con el marco del celular.

| Archivo | Qué muestra |
| --- | --- |
| `app-inicio.png` | Inicio: negocio, botón "Nuevo cobro", cobrado hoy, pendiente, vencidos y equipo |
| `app-cobros.png` | Lista de cobros del día con sus estados |
| `app-nuevo-cobro.png` | Nuevo cobro de $150 con propina del 10 %: push, QR o liga, y "Cobrar $165.00 por push" |
| `app-cobro-pagado.png` | Cobro pagado con el código de factura para el cliente |
| `app-cobro-qr.png` | Plan B: esperando el pago con QR y cuenta regresiva |

## Lo que falta

- Una conversación tomada de un WhatsApp real, si se quiere sustituir la recreación.
- Capturas en un teléfono real, si se quieren con la barra de estado y el teclado nativos.
