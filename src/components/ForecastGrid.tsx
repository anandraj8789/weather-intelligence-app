import { useState } from 'react';
import { Droplets, Sunrise, Sunset, Wind } from 'lucide-react';
import type { ForecastDay, TempUnit } from '../types/weather';
import {
  formatForecastDate,
  formatLocalTimeFromISO,
  formatTemp,
  formatTempValue,
  formatWindSpeed,
  getWeatherCodeInfo,
} from '../utils/weatherCodes';
import { WeatherIcon } from './WeatherIcon';

interface ForecastGridProps {
  daily: ForecastDay[];
  unit: TempUnit;
}

export function ForecastGrid({ daily, unit }: ForecastGridProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (daily.length === 0) return null;

  const weekMin = Math.min(...daily.map((d) => d.tempMin));
  const weekMax = Math.max(...daily.map((d) => d.tempMax));
  const span = Math.max(weekMax - weekMin, 1);

  const safeSelectedIndex = selectedIndex < daily.length ? selectedIndex : 0;
  const selectedDay = daily[safeSelectedIndex];
  const selectedDates = formatForecastDate(selectedDay.date, safeSelectedIndex);
  const selectedCondition = getWeatherCodeInfo(selectedDay.weatherCode);

  return (
    <section
      id="forecast"
      aria-labelledby="forecast-heading"
      className="space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2
            id="forecast-heading"
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900"
          >
            7-Day Forecast
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Daily minimum and maximum temperatures with expected sky conditions. Select any card for detailed metrics.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
          Weekly span: {formatTemp(weekMin, unit)} to {formatTemp(weekMax, unit)}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        {daily.map((day, idx) => {
          const { dayLabel, dateLabel } = formatForecastDate(day.date, idx);
          const condition = getWeatherCodeInfo(day.weatherCode);
          const isSelected = idx === safeSelectedIndex;

          const leftPct = ((day.tempMin - weekMin) / span) * 100;
          const widthPct = Math.max(((day.tempMax - day.tempMin) / span) * 100, 10);

          return (
            <button
              key={day.date}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-pressed={isSelected}
              className={`text-left rounded-xl p-4 border transition-colors flex flex-col justify-between gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                isSelected
                  ? 'bg-white border-sky-600 ring-1 ring-sky-600'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-semibold text-slate-900">
                    {dayLabel}
                  </div>
                  <div className="text-xs font-mono text-slate-500 mt-0.5">
                    {dateLabel}
                  </div>
                </div>
                <WeatherIcon
                  code={day.weatherCode}
                  isDay={true}
                  className="w-6 h-6 shrink-0"
                />
              </div>

              <div className="min-h-9 flex items-center">
                <span className="text-xs font-medium text-slate-700 leading-snug">
                  {condition.label}
                </span>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-baseline justify-between font-mono tabular-nums">
                  <span className="text-xs text-slate-500">
                    Low {formatTempValue(day.tempMin, unit)}
                  </span>
                  <span className="text-base font-bold text-slate-900">
                    {formatTempValue(day.tempMax, unit)}
                  </span>
                </div>

                <div
                  className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden relative"
                  aria-hidden="true"
                >
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-500 to-amber-500"
                    style={{
                      left: `${leftPct}%`,
                      width: `${Math.min(widthPct, 100 - leftPct)}%`,
                    }}
                  />
                </div>

                <div className="text-[11px] font-mono tabular-nums text-slate-500 flex items-center justify-between">
                  <span>Precip</span>
                  <span>{day.precipitationProbabilityMax}%</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Detailed inspection bar for the selected forecast day */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <WeatherIcon
            code={selectedDay.weatherCode}
            isDay={true}
            className="w-7 h-7 shrink-0"
          />
          <div>
            <div className="text-sm font-semibold text-slate-900">
              {selectedDates.dayLabel}, {selectedDates.dateLabel} — {selectedCondition.label}
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
              Min {formatTemp(selectedDay.tempMin, unit)} · Max {formatTemp(selectedDay.tempMax, unit)} · Feels like max {formatTemp(selectedDay.apparentTempMax, unit)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-slate-500">Precipitation</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900">
                {selectedDay.precipitationSum.toFixed(1)} mm ({selectedDay.precipitationProbabilityMax}%)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-slate-500">Max Wind</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900">
                {formatWindSpeed(selectedDay.windSpeedMax, unit)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Sunrise className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-slate-500">Sunrise / UV</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900">
                {formatLocalTimeFromISO(selectedDay.sunrise)} · UV {selectedDay.uvIndexMax.toFixed(1)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Sunset className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-slate-500">Sunset</div>
              <div className="font-mono tabular-nums font-semibold text-slate-900">
                {formatLocalTimeFromISO(selectedDay.sunset)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
