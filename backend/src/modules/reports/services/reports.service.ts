import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { centsToPesos } from '../../../shared/money/money';
import type { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/services/users.service';
import {
  CSV_HEADERS,
  MAX_EXPORT_DAYS,
  REPORT_TIME_ZONE,
} from '../constants/reports.constants';
import type {
  ChargesExport,
  DailySummary,
  PersonSummary,
  ReportOverview,
} from '../interfaces/report.interfaces';
import { logoVersion } from '../../businesses/policies/logo-image.policy';
import { toCsv } from '../policies/csv.policy';
import { invoiceColumn } from '../policies/invoice-column.policy';
import {
  byMethod,
  change,
  dailyPaid,
  type DayStatusRow,
  type MethodRow,
  paymentRate,
  periodRange,
} from '../policies/overview.policy';

interface StatusRow {
  seller_id: number;
  status: string;
  count: string;
  cents: string;
  tips: string;
}

const DAY_MS = 86_400_000;

/**
 * Reportes de solo lectura sobre los cobros. Todo se limita al negocio de
 * quien pide; un vendedor solo ve lo suyo. Los días se cuentan en la hora de
 * la Ciudad de México.
 */
@Injectable()
export class ReportsService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly users: UsersService,
  ) {}

  async today(user: User): Promise<DailySummary> {
    const date = todayInMexico();
    const rows = await this.dataSource.query<StatusRow[]>(
      `SELECT seller_id, status, count(*) AS count, coalesce(sum(amount_cents), 0) AS cents,
              coalesce(sum(tip_cents), 0) AS tips
         FROM charges
        WHERE business_id = $1
          AND ($2::int IS NULL OR seller_id = $2)
          AND (created_at AT TIME ZONE $3)::date = $4::date
        GROUP BY seller_id, status`,
      [user.businessId, sellerFilter(user), REPORT_TIME_ZONE, date],
    );

    const total = (status: string, field: 'count' | 'cents' | 'tips') =>
      rows
        .filter((r) => r.status === status)
        .reduce((sum, r) => sum + Number(r[field]), 0);

    return {
      date,
      paid: {
        count: total('paid', 'count'),
        amount: centsToPesos(total('paid', 'cents')),
        tips: centsToPesos(total('paid', 'tips')),
      },
      pending: {
        count: total('pending', 'count'),
        amount: centsToPesos(total('pending', 'cents')),
      },
      expired: { count: total('expired', 'count') },
      byPerson:
        user.role === 'admin'
          ? await this.byPerson(user.businessId, rows)
          : null,
    };
  }

  /**
   * Resumen de los últimos `days` días (hoy incluido) contra los `days`
   * anteriores. Los cobros cuentan en el día en que se crearon, como en el
   * corte de hoy.
   */
  async overview(user: User, days: number): Promise<ReportOverview> {
    const range = periodRange(todayInMexico(), days);
    const scope = [user.businessId, sellerFilter(user), REPORT_TIME_ZONE];
    const where = `business_id = $1 AND ($2::int IS NULL OR seller_id = $2)
          AND (created_at AT TIME ZONE $3)::date BETWEEN $4::date AND $5::date`;

    const [byDay, previous, methods, hours, business] = await Promise.all([
      this.dataSource.query<DayStatusRow[]>(
        `SELECT to_char((created_at AT TIME ZONE $3)::date, 'YYYY-MM-DD') AS day,
                status, count(*) AS count, coalesce(sum(amount_cents), 0) AS cents,
                coalesce(sum(tip_cents), 0) AS tips
           FROM charges WHERE ${where}
          GROUP BY 1, 2`,
        [...scope, range.from, range.to],
      ),
      this.dataSource.query<{ cents: string }[]>(
        `SELECT coalesce(sum(amount_cents), 0) AS cents
           FROM charges WHERE ${where} AND status = 'paid'`,
        [...scope, range.previousFrom, range.previousTo],
      ),
      this.dataSource.query<MethodRow[]>(
        `SELECT paid_via AS method, count(*) AS count, coalesce(sum(amount_cents), 0) AS cents
           FROM charges WHERE ${where} AND status = 'paid'
          GROUP BY 1`,
        [...scope, range.from, range.to],
      ),
      this.dataSource.query<{ hour: number }[]>(
        `SELECT extract(hour FROM created_at AT TIME ZONE $3)::int AS hour
           FROM charges WHERE ${where} AND status = 'paid'
          GROUP BY 1 ORDER BY count(*) DESC, 1 LIMIT 1`,
        [...scope, range.from, range.to],
      ),
      this.dataSource.query<{ name: string; logo_key: string | null }[]>(
        `SELECT name, logo_key FROM businesses WHERE id = $1`,
        [user.businessId],
      ),
    ]);

    const daily = dailyPaid(range.from, days, byDay);
    const paidCount = daily.reduce((sum, d) => sum + d.count, 0);
    const paidCents = byDay
      .filter((r) => r.status === 'paid')
      .reduce((sum, r) => sum + Number(r.cents), 0);
    const paidTips = byDay
      .filter((r) => r.status === 'paid')
      .reduce((sum, r) => sum + Number(r.tips ?? 0), 0);
    const previousCents = Number(previous[0]?.cents ?? 0);

    return {
      businessName: business[0]?.name ?? '',
      logoVersion: logoVersion(business[0]?.logo_key ?? null),
      days,
      from: range.from,
      to: range.to,
      paid: {
        count: paidCount,
        amount: centsToPesos(paidCents),
        tips: centsToPesos(paidTips),
      },
      previousPaidAmount: centsToPesos(previousCents),
      paidChange: change(paidCents, previousCents),
      averageTicket:
        paidCount === 0
          ? null
          : centsToPesos(Math.round(paidCents / paidCount)),
      paymentRate: paymentRate(byDay),
      daily,
      byMethod: byMethod(methods),
      peakHour: hours[0]?.hour ?? null,
    };
  }

  async exportCharges(
    user: User,
    from?: string,
    to?: string,
  ): Promise<ChargesExport> {
    const range = exportRange(from, to);
    const rows = await this.dataSource.query<
      {
        id: number;
        fecha: string;
        vendedor: string;
        payer_phone: string | null;
        amount_cents: number;
        tip_cents: number;
        concept: string | null;
        status: string;
        paid_via: string | null;
        paid_at: string | null;
        customer_uuid: string | null;
        global_uuid: string | null;
      }[]
    >(
      `SELECT c.id,
              to_char(c.created_at AT TIME ZONE $3, 'YYYY-MM-DD HH24:MI') AS fecha,
              u.name AS vendedor, c.payer_phone, c.amount_cents, c.tip_cents, c.concept, c.status, c.paid_via,
              to_char(c.paid_at AT TIME ZONE $3, 'YYYY-MM-DD HH24:MI') AS paid_at,
              (SELECT i.uuid FROM invoices i
                WHERE i.charge_id = c.id AND i.kind = 'customer' AND i.status = 'valid'
                LIMIT 1) AS customer_uuid,
              (SELECT CASE WHEN i.status = 'valid' THEN i.uuid ELSE '' END
                 FROM invoice_charges ic JOIN invoices i ON i.id = ic.invoice_id
                WHERE ic.charge_id = c.id AND i.status IN ('pending', 'issuing', 'valid')
                LIMIT 1) AS global_uuid
         FROM charges c JOIN users u ON u.id = c.seller_id
        WHERE c.business_id = $1
          AND ($2::int IS NULL OR c.seller_id = $2)
          AND (c.created_at AT TIME ZONE $3)::date BETWEEN $4::date AND $5::date
        ORDER BY c.id`,
      [
        user.businessId,
        sellerFilter(user),
        REPORT_TIME_ZONE,
        range.from,
        range.to,
      ],
    );

    const csv = toCsv(
      CSV_HEADERS,
      rows.map((r) => [
        r.id,
        r.fecha,
        r.vendedor,
        r.payer_phone,
        centsToPesos(r.amount_cents - r.tip_cents).toFixed(2),
        centsToPesos(r.tip_cents).toFixed(2),
        centsToPesos(r.amount_cents).toFixed(2),
        r.concept,
        r.status,
        r.paid_via,
        r.paid_at,
        invoiceColumn(r.customer_uuid, r.global_uuid),
      ]),
    );
    return { filename: `cobros-${range.from}_${range.to}.csv`, csv };
  }

  /** Cada persona activa del equipo (o inactiva con cobros hoy), la que más cobró primero. */
  private async byPerson(
    businessId: number,
    rows: StatusRow[],
  ): Promise<PersonSummary[]> {
    const team = await this.users.list({ businessId });
    return team
      .filter((u) => u.active || rows.some((r) => r.seller_id === u.id))
      .map((u) => {
        const mine = rows.filter((r) => r.seller_id === u.id);
        const of = (status: string, field: 'count' | 'cents' | 'tips') =>
          mine
            .filter((r) => r.status === status)
            .reduce((sum, r) => sum + Number(r[field]), 0);
        return {
          userId: u.id,
          name: u.name,
          role: u.role,
          paidCount: of('paid', 'count'),
          paidAmount: centsToPesos(of('paid', 'cents')),
          paidTips: centsToPesos(of('paid', 'tips')),
          pendingCount: of('pending', 'count'),
        };
      })
      .sort(
        (a, b) =>
          b.paidAmount - a.paidAmount || a.name.localeCompare(b.name, 'es'),
      );
  }
}

/** El vendedor solo ve lo suyo; el admin, todo el negocio (null = sin filtro). */
const sellerFilter = (user: User): number | null =>
  user.role === 'admin' ? null : user.id;

function todayInMexico(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: REPORT_TIME_ZONE,
  }).format(new Date());
}

/** Valida el rango: fechas reales, `to` >= `from` y como máximo MAX_EXPORT_DAYS días. */
function exportRange(from?: string, to?: string): { from: string; to: string } {
  const start = from ?? to ?? todayInMexico();
  const end = to ?? from ?? todayInMexico();
  const startMs = Date.parse(`${start}T00:00:00Z`);
  const endMs = Date.parse(`${end}T00:00:00Z`);
  const isReal = (value: string, ms: number) =>
    !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(value);
  if (!isReal(start, startMs) || !isReal(end, endMs))
    throw new BadRequestException('Esa fecha no existe');
  if (endMs < startMs)
    throw new BadRequestException('La fecha final es anterior a la inicial');
  if ((endMs - startMs) / DAY_MS + 1 > MAX_EXPORT_DAYS)
    throw new BadRequestException(
      `El rango máximo es de ${MAX_EXPORT_DAYS} días`,
    );
  return { from: start, to: end };
}
