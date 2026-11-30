import type { TempUnit, WeatherBundle } from '../types/weather';
import {
  formatCoordinates,
  formatLocalTimeFromISO,
  formatTemp,
  formatWindDirection,
  formatWindSpeed,
  getWeatherCodeInfo,
} from '../utils/weatherCodes';
import { generateWeatherSummary } from '../utils/weatherIntelligence';
import { WeatherIcon } from './WeatherIcon';

interface CurrentWeatherHeroProps {
  weather: WeatherBundle;
  unit: TempUnit;
}

export function CurrentWeatherHero({ weather, unit }: CurrentWeatherHeroProps) {
  const { location, current, daily, timezone, timezoneAbbreviation } = weather;
  const condition = getWeatherCodeInfo(current.weatherCode);
  const today = daily[0];
  const summary = generateWeatherSummary(weather, unit);

  const locationContext = [location.admin1, location.country]
    .filter(Boolean)
    .join(', ');

  const metrics = [
    {
      label: 'Wind Speed',
      value: formatWindSpeed(current.windSpeed, unit),
      sub: `${formatWindDirection(current.windDirection)} · Gusts ${formatWindSpeed(current.windGusts, unit)}`,
    },
    {
      label: 'Humidity',
      value: `${current.humidity}%`,
      sub: `Cloud cover ${current.cloudCover}%`,
    },
    {
      label: 'Today Range',
      value: today
        ? `${formatTemp(today.tempMin, unit)} – ${formatTemp(today.tempMax, unit)}`
        : '—',
      sub: `Feels like ${formatTemp(current.apparentTemperature, unit)}`,
    },
    {
      label: 'Precipitation',
      value: `${current.precipitation.toFixed(1)} mm`,
      sub: today
        ? `${today.precipitationProbabilityMax}% max chance today`
        : 'Current hour',
    },
  ];

  return (
    <section
      id="overview"
      aria-labelledby="current-city-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-500">
              <span>{formatCoordinates(location.latitude, location.longitude)}</span>
              {location.elevation !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{Math.round(location.elevation)} m elev.</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                {timezone} ({timezoneAbbreviation})
              </span>
              <span aria-hidden="true">·</span>
              <span>Observed {formatLocalTimeFromISO(current.time)}</span>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1
                id="current-city-heading"
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance"
              >
                {location.name}
              </h1>
              {locationContext && (
                <span className="text-base sm:text-lg font-medium text-slate-500">
                  {locationContext}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 py-2">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                <WeatherIcon
                  code={current.weatherCode}
                  isDay={current.isDay}
                  className="w-9 h-9"
                />
              </div>
              <div>
                <div className="font-mono tabular-nums text-5xl sm:text-6xl font-bold tracking-tight text-slate-900 leading-none">
                  {formatTemp(current.temperature, unit)}
                </div>
                <div className="mt-2 text-sm font-medium text-slate-700">
                  {condition.label}
                  <span className="mx-2 text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-500 font-mono tabular-nums">
                    Feels like {formatTemp(current.apparentTemperature, unit)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Current Weather Summary
            </h2>
            <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
              {summary}
            </p>
          </div>
        </div>

        <div className="lg:col-span-5 lg:border-l lg:border-slate-200 lg:pl-8 flex flex-col justify-between">
          <div className="grid grid-cols-2 gap-x-6 gap-y-6 h-full content-between">
            {metrics.map((metric, idx) => (
              <div
                key={metric.label}
                className={idx < 2 ? 'pb-5 border-b border-slate-100' : ''}
              >
                <div className="text-xs font-medium text-slate-500">
                  {metric.label}
                </div>
                <div className="mt-1.5 font-mono tabular-nums text-xl sm:text-2xl font-semibold text-slate-900">
                  {metric.value}
                </div>
                <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {metric.sub}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
