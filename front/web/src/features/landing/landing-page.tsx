import { DM_Mono, Hanken_Grotesk } from 'next/font/google';
import Script from 'next/script';
import { siteUrl } from '@/shared/config/site-url';
import { contact as defaultContact, mainAction, navLinks, pricing as defaultPricing, routes, type Contact, type Plan } from './content';
import { Audience } from './components/audience';
import { Channels } from './components/channels';
import { Closing } from './components/closing';
import { Faq } from './components/faq';
import { Hero } from './components/hero';
import { Invoice } from './components/invoice';
import { LandingHeader } from './components/landing-header';
import { Methods } from './components/methods';
import { Pricing } from './components/pricing';
import { Safety } from './components/safety';
import { Steps } from './components/steps';
import { Team } from './components/team';

/*
  Diseño hecho con taste-skill 2.5.1 (kit en public/assets; la paleta y lo de adentro de
  las ventanas en public/inicio/inicio.css).
  tipo: software (cobros CoDi, fintech). Brief: docs/landing/brief-rediseno-taste-skill.md
  (identidad A: logo y verde pino #047857; tema claro y oscuro).
  reparto: hero centred · paleta de la marca (verde del logo, no la dealt warm-black-gold) ·
  letra Hanken Grotesk + DM Mono (next/font) · radio soft · botones solid · logo propio (en lugar de la
  marca dealt "initial") · nav-cards re-repartida a nav-centre (no hay fotografías) ·
  footer-dark · close-type · ritmo surface-pairs (equipo y canales) · fondo sage ·
  efecto gradient-mesh en la ventana del hero · fondos de tarjetas painterly-landscape ·
  momentos: liquid-type (#seguridad) e iris-opens (#equipo)
*/

/**
 * Atributos que el kit lee en <html> (tipo de página, radio, botones, fondo) y las clases
 * de la entrada del hero y de los momentos. Corre antes de pintar, como un script del head.
 */
const pageSetup = `(function(){var h=document.documentElement;try{var t=localStorage.getItem('cobrale-tema');if(t==='light'||t==='dark')h.setAttribute('data-theme',t)}catch(e){}h.setAttribute('data-type','software');h.setAttribute('data-radius','soft');h.setAttribute('data-ground','sage');h.setAttribute('data-buttons','solid');h.setAttribute('data-motion','');h.classList.add('m-enter','mo-js');setTimeout(function(){h.classList.add('m-enter-done')},700);setTimeout(function(){h.classList.add('mo-safe')},2500)})()`;

// Letras de la página, servidas por Next desde el mismo sitio (sin pedirlas a Google al cargar).
const text = Hanken_Grotesk({ subsets: ['latin'], weight: 'variable' });
// La mono solo aparece en datos chicos (pasos, montos de los mocks): no se precarga.
const mono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], preload: false });
const fontVars = `:root:root{--font-display:${text.style.fontFamily},system-ui,sans-serif;--font-text:${text.style.fontFamily},system-ui,sans-serif;--font-mono:${mono.style.fontFamily},ui-monospace,Menlo,Consolas,monospace}`;

const stylesheets = [
  '/assets/system.css',
  '/assets/ui/cards.css',
  '/assets/motion/motion.css',
  '/assets/backgrounds/backgrounds.css',
  '/assets/layout/layout.css',
  '/assets/icons/icon.css',
  '/assets/ui/base.css',
  '/assets/ui/notify/fragment.css',
  '/assets/ui/doc/fragment.css',
  '/assets/ui/window/fragment.css',
  '/assets/ui/stat/fragment.css',
  '/inicio/inicio.css',
];

const modules = ['/assets/system.js', '/assets/motion/motion.js', '/assets/layout/layout.js'];

interface LandingPageProps {
  pricing?: Plan | null;
  contact?: Contact | null;
  /** Mostrar avisos de datos pendientes. Por defecto, solo fuera de producción. */
  showPending?: boolean;
}

/**
 * La página de inicio completa. Para agregar, quitar o mover una sección, cambia su
 * línea aquí; los textos están en content.ts.
 */
export function LandingPage({
  pricing = defaultPricing,
  contact = defaultContact,
  showPending = process.env.NODE_ENV !== 'production',
}: LandingPageProps) {
  const showPricing = Boolean(pricing) || showPending;
  const links = showPricing ? [...navLinks.slice(0, 3), { href: '#precio', label: 'Precio' }, navLinks[3]] : navLinks;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: pageSetup }} />
      {stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="kit" />
      ))}
      <style href="cobrale-fonts" precedence="kit-fonts">
        {fontVars}
      </style>
      <link rel="modulepreload" href="/assets/moments/moments.js" />
      <link rel="modulepreload" href="/assets/moments/lib.js" />
      <link rel="modulepreload" href="/assets/moments/iris-opens/moment.js" />
      <link rel="modulepreload" href="/assets/moments/liquid-type/moment.js" />

      <LandingHeader links={links} />
      <main id="top">
        <Hero />
        <Audience />
        <Methods siteUrl={siteUrl} />
        <Safety />
        <Invoice />
        <Team />
        <Channels />
        <Steps />
        <Pricing plan={pricing} showPending={showPending} />
        <Faq contact={contact} showPending={showPending} />
        <Closing />
      </main>
      {/* Barra fija del celular con la acción principal; system.js la muestra cuando el botón del hero ya no se ve. */}
      <nav className="actionbar" aria-label="Acciones rápidas">
        <a className="btn btn--primary" href={routes.register}>
          {mainAction}
        </a>
      </nav>

      {/* Después de hidratar: los scripts del kit cambian el DOM (menú del celular, bucles,
          momentos) y React no debe encontrarse esos cambios al hidratar. */}
      {modules.map((src) => (
        <Script key={src} type="module" src={src} strategy="afterInteractive" />
      ))}
    </>
  );
}
