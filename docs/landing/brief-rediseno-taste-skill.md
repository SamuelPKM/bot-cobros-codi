# Brief: rediseño de la landing de Cóbrale con taste-skill

Para usar con `taste-skill:design-taste-frontend` (y para quien revise el resultado). Todo lo que
dice "Cóbrale hace…" sale del producto y de la landing actual: no hay que inventar nada más.

---

## 1. El encargo en una frase

Una página de inicio que haga que el dueño de un negocio chico en México **entienda en 5 segundos
que puede cobrar con CoDi desde su celular sin terminal**, **confíe** en que su dinero está seguro
y **se registre**, sin que parezca una plantilla ni algo generado con IA.

- **Tipo de página:** sitio de producto (software / fintech para negocios chicos).
- **Acción principal:** "Registrar mi negocio" → `/registro`.
- **Acción secundaria:** "Probar la demo" → `/demo` (cobra de verdad, hasta $1.00 por cobro).
- **Idioma:** español de México. Tú, no usted.

## 2. Para quién es

- **Quién:** dueños y encargados de oficios y negocios chicos: barbería, fonda, plomería,
  repartidores, mostradores. Cobran hoy en efectivo o pidiendo transferencias que revisan a mano.
- **Dónde la ven:** en el **celular**, casi siempre de día, muchas veces dentro del negocio, a
  veces porque alguien les pasó la liga por WhatsApp. El celular manda; el escritorio es secundario.
- **Qué les preocupa:** que el dinero no llegue o se quede en un intermediario, cobrar dos veces a
  un cliente, que sea complicado, tener que rentar una terminal, dar factura.
- **Segundo público:** el **cliente de esos negocios** que llega a facturar su compra
  (`/facturar`). Debe encontrar esa página sin buscar.

## 3. Qué es Cóbrale (hechos que se pueden usar)

- Manda la **solicitud de pago CoDi** directo al celular del cliente, que acepta con un toque en
  la app de su banco. Si no le llega: **QR** o **liga de pago** desde el mismo cobro (plan A, B y C).
  La liga acepta CoDi o tarjeta y vence en 24 horas.
- **El dinero no pasa por Cóbrale:** cada negocio usa su propia cuenta de **pey** (el proveedor que
  procesa los pagos CoDi) y los pagos llegan directo a esa cuenta.
- **Aviso al instante** ("Pago recibido") con la clave de rastreo.
- **Nunca cobra dos veces:** si la red falla a la mitad de un envío, no reintenta solo; avisa al
  negocio. **"Pagado" quiere decir pagado:** antes de marcarlo consulta la operación con pey y
  compara el monto.
- **Llaves cifradas:** la API key y los secretos se guardan cifrados (AES-256-GCM); cada negocio
  solo ve su información.
- **Propina** en el mismo pago (10, 15, 20 % u otra), separada en los reportes.
- **Factura:** cada pago confirmado genera un código; el cliente factura solo en `/facturar` y
  descarga PDF y XML. El negocio configura sus datos fiscales y su CSD una vez. La propina no se factura.
- **Tres canales con la misma cuenta:** app para el equipo, panel web y **WhatsApp**
  (`cobra 150 a 5512345678 corte`, `qr 150 corte`, `liga 150 corte`, `resumen`).
- **Equipo:** roles de administrador y vendedor, tope por vendedor, invitaciones de un solo uso
  (7 días), corte del día por persona, reportes de 7, 30 y 90 días y CSV de hasta 93 días.
- **Arranque:** un asistente de tres pasos conecta la cuenta de pey; valida la API key antes de
  guardar nada. "De cero a tu primer cobro en una tarde."
- **Aviso legal obligatorio:** "Cóbrale no es un producto oficial de pey ni de Banco de México.
  CoDi® es una marca de Banco de México."

## 4. Lo que debe sentir quien la ve

**Confiable, clara, de aquí.** Como una herramienta seria que usa gente que trabaja, no como una
startup de cripto ni como un banco frío.

- Sobria y precisa, con calidez en los ejemplos (oficios, montos reales en pesos).
- Mexicana por el lenguaje y los casos, **sin folclor** (nada de papel picado, calaveras ni
  sombreros).
- La seguridad se demuestra con explicaciones concretas, no con candados, escudos ni sellos.

## 5. Decisión de identidad (marcar una antes de empezar)

- [ ] **A. Conservar la marca:** logo (cuadro verde con la "C") y verde pino `#047857` como color
      principal. taste-skill puede proponer el resto (neutros, acentos, tipografía, composición).
- [ ] **B. Rediseño completo:** taste-skill elige paleta y tipografía; solo se conserva el logo.

Recomendación: **A**. El verde ya se asocia con "pagado" en el producto (app, panel, avisos) y
cambiarlo solo en la landing la desconecta del resto.

## 6. Efectos y movimiento

- **Cero WebGL, cero shaders, cero objetos 3D, cero escenas de scroll.** Es una herramienta que
  mueve dinero: los efectos le restan confianza.
- Una entrada en la portada y **un solo momento propio**. Propuesta: el chat de WhatsApp que se
  reproduce como conversación (vendedor escribe, Cóbrale responde, llega "Pagado"). Ya existe en
  `hero.tsx` y funciona solo con CSS.
- Todo respeta `prefers-reduced-motion`.

## 7. Estructura sugerida (una idea por pantalla)

1. **Portada:** la promesa ("Cobra con un mensaje. Te pagan desde su banco."), registro y demo, y
   el producto en acción (chat de WhatsApp o captura real de la app).
2. **Para quién:** tres oficios con su monto y su momento de cobro (barbería $150, fonda $95 + 10 %,
   plomería $1,200).
3. **Cómo cobras:** push → QR → liga como plan A, B y C del mismo cobro.
4. **Tu dinero y la seguridad:** el dinero va directo a tu cuenta de pey; no cobra dos veces;
   verifica con pey antes de avisar; llaves cifradas. Pantalla tranquila, sin adornos.
5. **Propina y factura:** propina en el mismo pago; código de factura y enlace a `/facturar`.
6. **Tu equipo y tu corte:** roles, topes, corte del día (el recibo de ejemplo funciona bien), reportes.
7. **Desde donde ya estás:** WhatsApp, app y panel.
8. **Cómo empiezas:** asistente de tres pasos con pey; qué necesitas.
9. **Preguntas frecuentes.**
10. **Cierre** con registro y demo, y pie con aviso legal, "Facturar una compra" y aviso de privacidad.

(Precio y contacto: ver sección 11.)

## 8. Voz y textos

- Como habla el cliente: "cobra 150 a 5512345678 corte de pelo", "Deja de revisar transferencias a
  mano". Frases cortas, verbos concretos, montos en pesos.
- Los textos actuales están en `front/web/src/features/landing/content.ts` y son la base: se pueden
  pulir, pero **no agregar afirmaciones nuevas** sin confirmarlas.
- **Prohibido:** "revoluciona", "potencia tu negocio", "sin complicaciones", "todo en un solo lugar",
  "solución integral", "innovador", "de última generación", "seamless", cualquier anglicismo
  evitable, y emojis como íconos.

## 9. Lo que no se puede afirmar ni mostrar

- Cifras de uso, clientes o montos procesados que no existan ("+10,000 negocios", "99.9 %").
- Testimonios, logos de clientes o fotos de personas presentadas como clientes si no son reales y
  con permiso.
- Logos de bancos, de Banxico o de pey como aval, ni insignias o sellos de seguridad decorativos.
- "Sin comisiones" o "gratis" hasta confirmar el precio y lo que cobra pey por operación.
- Fotos de stock genéricas de "gente sonriendo con el celular". Si no hay fotos propias, mejor
  interfaz real y tipografía.

## 10. Restricciones técnicas

- Trabajar **dentro de la app de Next.js** (`front/web`, App Router, Next 16, React 19,
  Tailwind 4), no en HTML suelto. Leer `front/web/AGENTS.md` (las guías de Next están en
  `node_modules/next/dist/docs`).
- La landing vive en `src/app/(marketing)` y `src/features/landing`. Los textos siguen en
  `content.ts`.
- **No romper:**
  - `/facturar` (portal de facturación) y su enlace desde la landing.
  - Las rutas `/registro`, `/entrar`, `/demo`, `/privacidad`.
  - **Tema claro y oscuro** con el botón y la elección guardada sin destello (script en
    `(marketing)/layout.tsx`).
  - Lo que arregló la auditoría: menú de secciones en celular, encabezado que cabe a 320 px,
    "Saltar al contenido", cierre dentro de `<main>`, controles de 44 px, contraste ≥ 4.5:1 en los
    dos temas, foco visible, selección y scroll con la paleta.
  - SEO: metadatos, imagen para compartir, `sitemap.ts` y `robots.ts`.
- Sin dependencias nuevas sin preguntar. Imágenes optimizadas (`next/image`), sin fuentes de más.
- Al final deben pasar `npx vitest run`, `npm run lint`, `npm run typecheck` y `npm run build`
  (con `API_URL` definida).

## 11. Material que hay que juntar (lo pone el equipo)

Sin esto la página se verá genérica por más buena que sea la composición.

- [ ] **Capturas reales de la app** en un celular: nuevo cobro, cobro "Pagado", plan B con QR.
- [ ] **Capturas del panel web:** inicio con el corte del día y reportes (con datos de ejemplo).
- [ ] **Una conversación real de WhatsApp** con el bot (número de prueba, datos de ejemplo).
- [ ] **Un negocio real con permiso:** foto del lugar o de la persona, giro, qué cobra y una frase suya.
- [ ] **Precio:** plan, monto, periodo y condiciones (llena `pricing` en `content.ts`).
- [ ] **Contacto:** WhatsApp y correo (llena `contact` en `content.ts`).
- [ ] **Aviso de privacidad completo:** nombre o razón social, domicilio y correo del responsable.
- [ ] **Quién está detrás:** razón social o equipo y ciudad, para el pie.
- [ ] Confirmar qué cobra pey por operación, para poder decirlo con claridad.

## 12. Cómo sabremos que quedó bien

- En el celular, la portada dice qué es, para quién y qué hacer, sin bajar.
- Alguien que no conoce Cóbrale puede responder, después de 30 segundos: ¿el dinero pasa por
  ellos? ¿qué pasa si a mi cliente no le llega? ¿puedo dar factura?
- No tiene ninguna de las señales de plantilla: etiquetas en mayúsculas sobre cada título, tres
  tarjetas iguales con ícono, texto con degradado, vidrio esmerilado, cifras de relleno, fotos de stock.
- Pasa la revisión de taste-skill en el navegador y, después, `/impeccable audit` y
  `/impeccable critique`.
- Todas las pruebas, lint, tipos y build en verde.

---

## Instrucción sugerida para la sesión de taste-skill

> Usa taste-skill para rediseñar la landing de Cóbrale siguiendo `docs/landing/brief-rediseno-taste-skill.md`.
> Trabaja dentro de la app de Next.js en `front/web` (no en HTML suelto), conserva los textos de
> `content.ts`, la opción de identidad marcada en la sección 5, `/facturar`, los dos temas y todo lo
> de la sección 10. Sin WebGL ni efectos 3D. Antes de escribir código, dime qué paleta, tipografía y
> portada elegiste y por qué, y espera mi visto bueno.
