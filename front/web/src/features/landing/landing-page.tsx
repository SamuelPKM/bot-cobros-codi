import { DM_Mono, Hanken_Grotesk } from 'next/font/google';
import { contact as defaultContact, navLinks, pricing as defaultPricing, type Contact, type Plan } from './content';
import { Audience } from './components/audience';
import { ChargeLife } from './components/charge-life';
import { Channels } from './components/channels';
import { Closing, SiteFooter } from './components/closing';
import { Faq } from './components/faq';
import { Hero } from './components/hero';
import { Invoice } from './components/invoice';
import { Methods } from './components/methods';
import { MotionRoot } from './components/motion-root';
import { Pricing } from './components/pricing';
import { Safety } from './components/safety';
import { SiteHeader } from './components/site-header';
import { Steps } from './components/steps';
import { Team } from './components/team';
import './landing.css';

// Letras de la página: Hanken Grotesk para todo y DM Mono para montos, claves y comandos.
const text = Hanken_Grotesk({ subsets: ['latin'], weight: 'variable', variable: '--font-hanken' });
// La mono aparece más abajo y en datos chicos: no se precarga.
const mono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-dmmono', preload: false });

/**
 * Aplica el tema guardado (botón de tema, theme-toggle.tsx) antes de pintar, para que quien
 * eligió oscuro no vea un destello en claro. Corre mientras el navegador lee el HTML.
 */
const themeScript = `(function(){try{var t=localStorage.getItem("cobrale-tema");if(t==="light"||t==="dark")document.currentScript.parentElement.setAttribute("data-theme",t)}catch(e){}})()`;

/** Sin JavaScript, lo que entra con animación se muestra quieto desde el principio. */
const noScriptCss = '.landing [style*="opacity:0"],.landing [style*="opacity: 0"]{opacity:1!important}.landing [style*="transform"]{transform:none!important}';

interface LandingPageProps {
  pricing?: Plan | null;
  contact?: Contact | null;
  /** Mostrar avisos de datos pendientes. Por defecto, solo fuera de producción. */
  showPending?: boolean;
}

/**
 * La página de inicio completa. Las secciones son componentes del servidor; solo las
 * piezas que se mueven o se tocan son del cliente (ver cada componente). Para agregar,
 * quitar o mover una sección, cambia su línea aquí; los textos están en content.ts.
 */
export function LandingPage({
  pricing = defaultPricing,
  contact = defaultContact,
  showPending = process.env.NODE_ENV !== 'production',
}: LandingPageProps) {
  const showPricing = Boolean(pricing) || showPending;
  const links = showPricing ? [...navLinks.slice(0, -1), { href: '#precio', label: 'Precio' }, ...navLinks.slice(-1)] : navLinks;

  return (
    <div
      suppressHydrationWarning
      className={`landing ${text.variable} ${mono.variable} flex-1 bg-paper font-brand text-[1.0625rem] leading-normal text-ink antialiased`}
    >
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      <noscript>
        <style>{noScriptCss}</style>
      </noscript>
      <MotionRoot>
        <SiteHeader links={links} />
        <main id="contenido">
          <Hero />
          <ChargeLife />
          <Audience />
          <Methods />
          <Safety />
          <Invoice />
          <Team />
          <Channels />
          <Steps />
          <Pricing plan={pricing} showPending={showPending} />
          <Faq contact={contact} showPending={showPending} />
          <Closing />
        </main>
        <SiteFooter />
      </MotionRoot>
    </div>
  );
}
