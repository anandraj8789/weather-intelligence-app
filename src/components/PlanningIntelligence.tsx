import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  ShieldAlert,
  Sun,
  ThermometerSnowflake,
  Umbrella,
} from 'lucide-react';
import type { AdvisoryTone, IntelligenceAdvisory, TempUnit, WeatherBundle } from '../types/weather';
import { generatePlanningAdvisories } from '../utils/weatherIntelligence';

interface PlanningIntelligenceProps {
  weather: WeatherBundle;
  unit: TempUnit;
}

function getToneStyles(tone: AdvisoryTone) {
  switch (tone) {
    case 'storm':
      return {
        border: 'border-rose-200 bg-rose-50/50',
        labelColor: 'text-rose-700',
        iconBox: 'bg-rose-100 text-rose-700',
        Icon: ShieldAlert,
      };
    case 'rain':
      return {
        border: 'border-sky-200 bg-sky-50/50',
        labelColor: 'text-sky-700',
        iconBox: 'bg-sky-100 text-sky-700',
        Icon: Umbrella,
      };
    case 'heat':
      return {
        border: 'border-amber-200 bg-amber-50/50',
        labelColor: 'text-amber-800',
        iconBox: 'bg-amber-100 text-amber-700',
        Icon: Droplets,
      };
    case 'cold':
      return {
        border: 'border-indigo-200 bg-indigo-50/40',
        labelColor: 'text-indigo-700',
        iconBox: 'bg-indigo-100 text-indigo-700',
        Icon: ThermometerSnowflake,
      };
    case 'uv':
      return {
        border: 'border-orange-200 bg-orange-50/40',
        labelColor: 'text-orange-800',
        iconBox: 'bg-orange-100 text-orange-700',
        Icon: Sun,
      };
    case 'optimal':
    default:
      return {
        border: 'border-emerald-200 bg-emerald-50/40',
        labelColor: 'text-emerald-700',
        iconBox: 'bg-emerald-100 text-emerald-700',
        Icon: CheckCircle2,
      };
  }
}

export function PlanningIntelligence({
  weather,
  unit,
}: PlanningIntelligenceProps) {
  const advisories: IntelligenceAdvisory[] = generatePlanningAdvisories(weather, unit);

  return (
    <section
      id="intelligence"
      aria-labelledby="intelligence-heading"
      className="space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2
            id="intelligence-heading"
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900"
          >
            Weather Intelligence &amp; Planning
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Actionable daily recommendations derived from current observations and 7-day forecast thresholds.
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 whitespace-nowrap shrink-0">
          {advisories.length} active {advisories.length === 1 ? 'advisory' : 'advisories'}
        </span>
      </div>

      <div
        className={`grid grid-cols-1 gap-4 ${
          advisories.length === 1
            ? 'md:grid-cols-1'
            : advisories.length === 2
              ? 'md:grid-cols-2'
              : 'md:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {advisories.map((item) => {
          const style = getToneStyles(item.tone);
          const IconComponent = style.Icon ?? AlertTriangle;

          return (
            <article
              key={item.id}
              className={`border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${style.border}`}
            >
              <div>
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${style.iconBox}`}
                  >
                    <IconComponent className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-semibold uppercase tracking-wider ${style.labelColor}`}
                    >
                      {item.statusLabel}
                    </div>
                  </div>
                </div>

                <h3 className="mt-3 font-display text-base font-semibold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                  {item.guidance}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-900/10 text-xs font-mono tabular-nums text-slate-600">
                {item.metricContext}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
