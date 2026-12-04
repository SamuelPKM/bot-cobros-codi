import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Reveal, RevealGroup, RevealItem } from '@/features/landing/components/reveal';
import { ThemeToggle } from '@/features/landing/components/theme-toggle';
import { wrap } from '@/features/landing/styles';
import { PrivacyToc } from '@/features/privacy/components/privacy-toc';
import { LogoMark } from '@/shared/ui/logo';

export const metadata: Metadata = { title: 'Aviso de privacidad · Cóbrale' };

// ANTES DE PUBLICAR: llena estos datos con los del responsable real (la
// persona del equipo titular de las credenciales de pey).
const RESPONSIBLE = {
  name: '[NOMBRE COMPLETO DEL RESPONSABLE]',
  address: '[DOMICILIO PARA OÍR Y RECIBIR NOTIFICACIONES]',
  email: '[CORREO DE CONTACTO PARA PRIVACIDAD]',
};
const UPDATED_AT = '24 de noviembre de 2026';

const sections = [
  { id: 'responsable', title: 'Quién es el responsable', icon: '🏢' },
  { id: 'datos', title: 'Qué datos tratamos', icon: '🗂️' },
  { id: 'finalidades', title: 'Para qué los usamos', icon: '🎯' },
  { id: 'compartimos', title: 'Con quién los compartimos', icon: '🤝' },
  { id: 'derechos', title: 'Tus derechos (ARCO)', icon: '⚖️' },
  { id: 'cookies', title: 'Cookies', icon: '🍪' },
  { id: 'conservacion', title: 'Cuánto tiempo los guardamos', icon: '⏳' },
  { id: 'cambios', title: 'Cambios a este aviso', icon: '🔔' },
] as const;

type SectionId = (typeof sections)[number]['id'];

/** Lo más importante del aviso, en tres frases, arriba de todo. */
const highlights = [
  { icon: '🚫', title: 'No vendemos tus datos', text: 'Ni los usamos para publicidad.' },
  { icon: '🍪', title: 'Una sola cookie', text: 'La que mantiene tu sesión iniciada.' },
  { icon: '🔒', title: 'Credenciales cifradas', text: 'Tu API key y tu contraseña nunca en texto.' },
];

export default function PrivacidadPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-40 border-b border-on-deep/10 bg-deep/95 text-on-deep backdrop-blur">
        <div className={`${wrap} flex h-16 items-center gap-4`}>
          <Link href="/" className="flex min-h-11 items-center gap-2 font-display text-[1.25rem] font-extrabold tracking-[-0.03em]">
            <LogoMark size={30} />
            Cóbrale
          </Link>
          <Link href="/" className="ml-auto hidden min-h-11 items-center text-[0.9375rem] font-semibold text-on-deep-muted hover:text-on-deep sm:flex">
            Volver al inicio
          </Link>
          <ThemeToggle className="ml-auto sm:ml-0" />
        </div>
      </header>

      {/* Portada en verde oscuro con lo esencial. */}
      <section className="relative isolate overflow-hidden bg-deep text-on-deep">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 -z-10 size-[28rem] rounded-full bg-[radial-gradient(closest-side,rgb(190_242_100/0.22),transparent)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(rgb(238_247_242/0.08)_1px,transparent_1.5px)] [background-size:22px_22px] [mask-image:linear-gradient(180deg,#000,transparent)]"
        />
        <div className={`${wrap} grid gap-10 pb-14 pt-12 md:pb-16 md:pt-16`}>
          <Reveal className="grid max-w-[44rem] gap-4">
            <p className="w-fit rounded-full bg-lime-dot px-3 py-1 text-[0.75rem] font-semibold text-[#0f241d]">
              Actualizado el {UPDATED_AT}
            </p>
            <h1 className="font-display text-[clamp(2.5rem,6vw,4rem)] font-extrabold leading-[1] tracking-[-0.035em]">
              Aviso de privacidad
            </h1>
            <p className="text-[1.125rem] text-on-deep-muted">
              Este aviso explica qué datos personales trata Cóbrale, para qué y cómo puedes ejercer tus derechos,
              conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares y su
              normativa. Cóbrale no es un producto oficial de pey ni de Banco de México.
            </p>
          </Reveal>
          <RevealGroup as="ul" className="grid gap-3 sm:grid-cols-3" delay={0.2} gap={0.1}>
            {highlights.map((item) => (
              <RevealItem
                as="li"
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-on-deep/15 bg-on-deep/[0.06] p-4 transition-colors hover:bg-on-deep/10"
              >
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-on-deep/10 text-[1.25rem]">
                  {item.icon}
                </span>
                <span>
                  <span className="block font-semibold">{item.title}</span>
                  <span className="block text-[0.9375rem] text-on-deep-muted">{item.text}</span>
                </span>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      <main className="bg-band">
        <div className={`${wrap} grid gap-10 py-12 md:py-16 lg:grid-cols-12 lg:gap-12`}>
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="rounded-2xl border border-line bg-card p-4 lg:sticky lg:top-24">
              <PrivacyToc items={sections.map(({ id, title }) => ({ id, title }))} />
            </div>
          </aside>

          <div className="grid gap-6 lg:col-span-8 xl:col-span-9">
            <Section id="responsable">
              <p>
                <strong>{RESPONSIBLE.name}</strong>, con domicilio en {RESPONSIBLE.address}, es responsable de los datos
                de las cuentas de Cóbrale. Para cualquier asunto de privacidad escribe a{' '}
                <strong>{RESPONSIBLE.email}</strong>.
              </p>
              <Callout>
                Cada negocio registrado cobra con su propia cuenta de pey. Respecto de los datos de las personas a
                quienes ese negocio les cobra, <strong>el responsable es el negocio</strong>, y Cóbrale los trata solo
                por su cuenta y para hacer el cobro.
              </Callout>
            </Section>

            <Section id="datos">
              <div className="grid gap-3 sm:grid-cols-2">
                <DataCard title="Del negocio y su equipo" tone="pine">
                  Nombre del negocio, nombre y usuario de cada persona, contraseña (guardada solo como huella cifrada,
                  nunca en texto), rol y tope por cobro.
                </DataCard>
                <DataCard title="Credenciales del negocio" tone="lime">
                  La API key y el secreto del webhook de pey, guardados cifrados.
                </DataCard>
                <DataCard title="De los cobros" tone="sky">
                  Monto, concepto, fecha, estatus y, en los cobros al celular, el número del cliente que paga. Los datos
                  bancarios del pago los maneja pey y el banco del cliente; Cóbrale solo recibe la clave de rastreo y el
                  estatus.
                </DataCard>
                <DataCard title="WhatsApp (opcional)" tone="amber">
                  El número de WhatsApp de quien vincula su cuenta y los mensajes que manda al bot para cobrar.
                </DataCard>
                <DataCard title="Datos técnicos" tone="rose" wide>
                  La dirección IP, para limitar abusos (en la demo se guarda solo una huella de ella), y una cookie de
                  sesión.
                </DataCard>
              </div>
              <p className="font-semibold text-pine">No tratamos datos personales sensibles.</p>
            </Section>

            <Section id="finalidades">
              <p>Finalidades necesarias para el servicio:</p>
              <CheckList
                items={[
                  'Crear y administrar la cuenta del negocio y de su equipo, e iniciar sesión.',
                  'Generar cobros CoDi (al celular, QR y liga de pago) con la cuenta de pey del negocio.',
                  'Confirmar los pagos y avisarlos en la web y por WhatsApp.',
                  'Mostrar al negocio sus cobros, resúmenes y reportes.',
                  'Proteger el servicio: límites de uso, prevención de fraude y seguridad.',
                  'Cumplir obligaciones legales y atender requerimientos de autoridad.',
                ]}
              />
              <Callout>No usamos los datos para publicidad ni para finalidades secundarias, y no los vendemos.</Callout>
            </Section>

            <Section id="compartimos">
              <p>Solo con quien hace posible el servicio, que los trata por nuestra cuenta:</p>
              <RevealGroup as="ul" className="grid gap-3 md:grid-cols-3" gap={0.08}>
                {[
                  { name: 'pey', text: 'Para generar los cobros CoDi y confirmar los pagos, conforme a sus términos y aviso de privacidad.' },
                  { name: 'Meta (WhatsApp)', text: 'Solo si vinculas tu WhatsApp, para recibir y mandar los mensajes del bot.' },
                  { name: 'Amazon Web Services', text: 'Hospeda la aplicación y la base de datos en servidores en Estados Unidos.' },
                ].map((partner) => (
                  <RevealItem as="li" key={partner.name} className="rounded-2xl border border-line bg-band p-4">
                    <p className="font-display text-[1.125rem] font-bold">{partner.name}</p>
                    <p className="mt-1 text-[0.9375rem] text-muted">{partner.text}</p>
                  </RevealItem>
                ))}
              </RevealGroup>
              <p>
                Estas remisiones no requieren tu consentimiento. Fuera de ellas, solo compartimos datos cuando la ley o
                una autoridad competente lo exigen.
              </p>
            </Section>

            <Section id="derechos">
              <RevealGroup as="ul" className="grid grid-cols-2 gap-3 sm:grid-cols-4" gap={0.08}>
                {[
                  { letter: 'A', word: 'Acceder', tone: 'bg-pine text-paper' },
                  { letter: 'R', word: 'Rectificar', tone: 'bg-lime-dot text-[#0f241d]' },
                  { letter: 'C', word: 'Cancelar', tone: 'bg-[#dbeafe] text-[#1e3a8a]' },
                  { letter: 'O', word: 'Oponerte', tone: 'bg-[#fdf3dc] text-[#8a5a00]' },
                ].map((right) => (
                  <RevealItem as="li" key={right.letter} className={`rounded-2xl p-4 ${right.tone}`}>
                    <span aria-hidden="true" className="block font-display text-[2.25rem] font-extrabold leading-none">
                      {right.letter}
                    </span>
                    <span className="mt-2 block font-semibold">{right.word}</span>
                  </RevealItem>
                ))}
              </RevealGroup>
              <p>
                Puedes <strong>acceder</strong> a tus datos, <strong>rectificarlos</strong>,{' '}
                <strong>cancelarlos</strong> u <strong>oponerte</strong> a su tratamiento, así como revocar tu
                consentimiento o limitar su uso. Escribe a <strong>{RESPONSIBLE.email}</strong> con tu nombre, el usuario
                o teléfono relacionado, qué derecho quieres ejercer y una copia de tu identificación. Te respondemos en un
                máximo de 20 días hábiles y, si procede, lo hacemos efectivo dentro de los 15 días hábiles siguientes.
              </p>
              <Callout>
                Si eres cliente de un negocio que te cobró con Cóbrale, puedes dirigirte a ese negocio o a nosotros, y le
                haremos llegar tu solicitud.
              </Callout>
            </Section>

            <Section id="cookies">
              <p>
                Usamos una sola cookie, necesaria para mantener tu sesión iniciada. No usamos cookies de publicidad ni de
                rastreo.
              </p>
            </Section>

            <Section id="conservacion">
              <p>
                Mientras la cuenta del negocio esté activa y, después, solo el tiempo que exijan las obligaciones legales
                y fiscales. Las conversaciones de la demo pública no piden cuenta ni datos de contacto.
              </p>
            </Section>

            <Section id="cambios">
              <p>Publicaremos cualquier cambio en esta página, con su fecha de actualización.</p>
            </Section>
          </div>
        </div>
      </main>

      <footer className="bg-deep text-on-deep-muted">
        <div className={`${wrap} flex flex-wrap items-center justify-between gap-4 py-8 text-sm`}>
          <p>© Cóbrale. Cóbrale no es un producto oficial de pey ni de Banco de México.</p>
          <Link href="/" className="font-semibold text-on-deep underline underline-offset-2">
            Volver al inicio
          </Link>
        </div>
      </footer>
    </div>
  );
}

function Section({ id, children }: { id: SectionId; children: ReactNode }) {
  const index = sections.findIndex((s) => s.id === id);
  const { title, icon } = sections[index];
  return (
    <Reveal as="section" className="rounded-3xl border border-line bg-card p-6 md:p-8">
      <div id={id} className="flex scroll-mt-24 items-center gap-4">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-pine-soft text-[1.375rem]">
          {icon}
        </span>
        <div>
          <p className="font-tech text-[0.75rem] tabular-nums text-pine">{String(index + 1).padStart(2, '0')}</p>
          <h2 className="font-display text-[1.375rem] font-bold leading-tight tracking-[-0.015em]">{title}</h2>
        </div>
      </div>
      <div className="mt-5 grid gap-4 text-ink/85">{children}</div>
    </Reveal>
  );
}

function Callout({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border-l-4 border-pine bg-pine-soft px-4 py-3 text-ink">{children}</p>;
}

const tones = {
  pine: 'border-t-pine',
  lime: 'border-t-lime-dot',
  sky: 'border-t-[#60a5fa]',
  amber: 'border-t-[#f59e0b]',
  rose: 'border-t-[#fb7185]',
} as const;

function DataCard({ title, tone, wide, children }: { title: string; tone: keyof typeof tones; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`rounded-2xl border border-line border-t-4 bg-band p-4 ${tones[tone]} ${wide ? 'sm:col-span-2' : ''}`}>
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-[0.9375rem] text-muted">{children}</p>
    </div>
  );
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-2.5">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-pine text-[0.75rem] text-paper">
            ✓
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}
