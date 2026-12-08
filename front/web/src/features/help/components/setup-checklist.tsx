import Link from 'next/link';
import { Card } from '@/shared/ui/card';
import type { HelpFacts } from '../interfaces/help.interface';
import { setupSteps } from '../policies/setup-steps.policy';

/** Los pasos para dejar el negocio listo, con su estado real (se revisa cada vez). */
export function SetupChecklist({ facts }: { facts: HelpFacts }) {
  const steps = setupSteps(facts);
  const done = steps.filter((s) => s.done).length;
  return (
    <Card
      title="Tu configuración"
      titleId="configuracion"
      subtitle={done === steps.length ? '¡Todo listo!' : `${done} de ${steps.length} pasos`}
    >
      <div className="mb-4 h-2 rounded-full bg-zinc-100" aria-hidden="true">
        <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ol className="flex flex-col divide-y divide-zinc-100">
        {steps.map((step) => (
          <li key={step.id} className="flex items-start gap-3 py-3">
            <span
              aria-hidden="true"
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step.done ? 'bg-emerald-600 text-white' : 'border-2 border-zinc-300 text-transparent'
              }`}
            >
              ✓
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-zinc-900">
                {step.title}
                <span className="sr-only">{step.done ? ': listo' : ': pendiente'}</span>
                {step.optional && !step.done && <span className="ml-2 text-xs font-normal text-zinc-500">opcional</span>}
              </p>
              <p className="text-sm text-zinc-600">{step.detail}</p>
            </div>
            <Link href={step.href} className="shrink-0 text-sm font-medium text-emerald-700 underline">
              {step.action}
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
