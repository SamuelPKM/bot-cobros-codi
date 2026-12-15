import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { getCurrentUser } from '@/features/auth/services/current-user.service';
import { BusinessHeader } from '@/features/businesses/components/business-header';
import { WebhookReminder } from '@/features/businesses/components/webhook-reminder';
import { getMyBusiness } from '@/features/businesses/services/business.service';
import { RecentCharges } from '@/features/charges/components/recent-charges';
import { listCharges } from '@/features/charges/services/charges.service';
import {
  HomeKpis,
  PaymentMethodsCard,
  PeriodSelector,
  SalesChartCard,
} from '@/features/reports/components/period-overview';
import { TeamToday } from '@/features/reports/components/today-summary';
import {
  getOverview,
  getTodaySummary,
  parseOverviewDays,
} from '@/features/reports/services/reports.service';

export const metadata: Metadata = { title: 'Inicio · Cóbrale' };

/** Cuántos cobros recientes caben en el inicio; el resto está en Cobros. */
const RECENT = 6;

export default function PanelPage({ searchParams }: PageProps<'/panel'>) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <PanelContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PanelContent({ searchParams }: Pick<PageProps<'/panel'>, 'searchParams'>) {
  const days = parseOverviewDays((await searchParams).dias);
  // El saludo y la fecha dependen de la hora: se calculan en cada visita.
  await connection();
  const now = new Date();
  const user = await getCurrentUser();
  const isAdmin = user.role === 'admin';
  const [summary, overview, charges, business] = await Promise.all([
    getTodaySummary(),
    getOverview(days),
    listCharges(RECENT),
    isAdmin ? getMyBusiness() : Promise.resolve(null),
  ]);
  const team = isAdmin && <TeamToday summary={summary} />;

  return (
    <>
      <BusinessHeader
        businessName={overview.businessName}
        logoVersion={overview.logoVersion}
        userName={user.name}
        role={user.role}
        now={now}
        actions={<PeriodSelector days={days} />}
      />
      {business && <WebhookReminder business={business} />}
      <HomeKpis today={summary} overview={overview} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SalesChartCard overview={overview} />
        </div>
        <PaymentMethodsCard overview={overview} />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className={team ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <RecentCharges charges={charges} showSeller={isAdmin} />
        </div>
        {team}
      </div>
    </>
  );
}

/** Mientras carga: la forma del inicio, sin datos. */
function PanelSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando el panel" className="flex animate-pulse flex-col gap-6">
      <div className="flex items-center gap-4">
        <div className="h-13 w-13 rounded-full bg-line" />
        <div className="h-8 w-64 rounded-lg bg-line" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-line/70" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-72 rounded-2xl bg-line/70 lg:col-span-2" />
        <div className="h-72 rounded-2xl bg-line/70" />
      </div>
    </div>
  );
}
