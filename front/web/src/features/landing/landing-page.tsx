import { contact as defaultContact, navLinks, pricing as defaultPricing, type Contact, type Plan } from './content';
import { Audience } from './components/audience';
import { Channels } from './components/channels';
import { Closing, Footer } from './components/closing';
import { ContactSection } from './components/contact-section';
import { Faq } from './components/faq';
import { Hero } from './components/hero';
import { HowItWorks } from './components/how-it-works';
import { LandingHeader } from './components/landing-header';
import { Methods } from './components/methods';
import { Pricing } from './components/pricing';
import { TeamAndReports } from './components/team-and-reports';
import { TipAndInvoice } from './components/tip-and-invoice';
import { Trust } from './components/trust';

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
  const links = navLinks.filter((link) => link.href !== '#precio' || showPricing);

  return (
    <>
      <LandingHeader links={links} />
      <main id="contenido">
        <Hero />
        <Audience />
        <Methods />
        <TipAndInvoice />
        <HowItWorks />
        <Channels />
        <TeamAndReports />
        <Trust />
        <Pricing plan={pricing} showPending={showPending} />
        <Faq />
        <ContactSection contact={contact} showPending={showPending} />
        <Closing />
      </main>
      <Footer />
    </>
  );
}
