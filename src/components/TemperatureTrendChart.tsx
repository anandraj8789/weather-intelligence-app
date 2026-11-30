import { useState } from 'react';
import type { ForecastDay, TempUnit } from '../types/weather';
import {
  convertTemp,
  formatForecastDate,
  formatTemp,
  getWeatherCodeInfo,
} from '../utils/weatherCodes';

interface TemperatureTrendChartProps {
  daily: ForecastDay[];
  unit: TempUnit;
}

export function TemperatureTrendChart({
  daily,
  unit,
}: TemperatureTrendChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (daily.length === 0) return null;

  const activeIdx = hoveredIdx !== null && hoveredIdx < daily.length ? hoveredIdx : 0;
  const activeDay = daily[activeIdx];
  const activeDate = formatForecastDate(activeDay.date, activeIdx);
  const activeCondition = getWeatherCodeInfo(activeDay.weatherCode);

  // Convert temperatures for chart coordinates
  const points = daily.map((day, idx) => ({
    idx,
    high: convertTemp(day.tempMax, unit),
    low: convertTemp(day.tempMin, unit),
    raw: day,
    labels: formatForecastDate(day.date, idx),
  }));

  const rawMin = Math.min(...points.map((p) => p.low));
  const rawMax = Math.max(...points.map((p) => p.high));
  const padding = Math.max((rawMax - rawMin) * 0.18, 2);
  const yMin = Math.floor(rawMin - padding);
  const yMax = Math.ceil(rawMax + padding);
  const ySpan = Math.max(yMax - yMin, 1);

  const svgWidth = 860;
  const svgHeight = 290;
  const padLeft = 52;
  const padRight = 28;
  const padTop = 26;
  const padBottom = 46;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const getX = (idx: number) =>
    points.length <= 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (points.length - 1)) * plotW;

  const getY = (val: number) =>
    padTop + ((yMax - val) / ySpan) * plotH;

  const highCoords = points.map((p) => ({ x: getX(p.idx), y: getY(p.high) }));
  const lowCoords = points.map((p) => ({ x: getX(p.idx), y: getY(p.low) }));

  const buildSmoothPath = (coords: Array<{ x: number; y: number }>) => {
    if (coords.length === 0) return '';
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i];
      const p1 = coords[i + 1];
      const cpX = (p0.x + p1.x) / 2;
      d += ` C ${cpX.toFixed(1)} ${p0.y.toFixed(1)}, ${cpX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  };

  const buildBandPath = (
    upper: Array<{ x: number; y: number }>,
    lower: Array<{ x: number; y: number }>
  ) => {
    if (upper.length === 0) return '';
    const topPath = buildSmoothPath(upper);
    const reversedLower = [...lower].reverse();
    let bottomSegment = ` L ${reversedLower[0].x.toFixed(1)} ${reversedLower[0].y.toFixed(1)}`;
    for (let i = 0; i < reversedLower.length - 1; i++) {
      const p0 = reversedLower[i];
      const p1 = reversedLower[i + 1];
      const cpX = (p0.x + p1.x) / 2;
      bottomSegment += ` C ${cpX.toFixed(1)} ${p0.y.toFixed(1)}, ${cpX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return `${topPath}${bottomSegment} Z`;
  };

  const highPath = buildSmoothPath(highCoords);
  const lowPath = buildSmoothPath(lowCoords);
  const bandPath = buildBandPath(highCoords, lowCoords);

  const tickCount = 4;
  const yTicks = Array.from({ length: tickCount + 1 }, (_, i) => {
    const value = yMin + (i / tickCount) * ySpan;
    return {
      value: Math.round(value),
      y: getY(value),
    };
  });

  const activeX = getX(activeIdx);
  const activeHighY = getY(points[activeIdx].high);
  const activeLowY = getY(points[activeIdx].low);

  return (
    <section
      id="trend"
      aria-labelledby="trend-heading"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2
            id="trend-heading"
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900"
          >
            7-Day Temperature Trend
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Daily maximum and minimum thermal curve across the forecast horizon.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-700">
          <div className="flex items-center gap-2">
            <span
              className="w-4 h-0.5 bg-orange-600 inline-block"
              aria-hidden="true"
            />
            <span>Daily High</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="w-4 h-0.5 bg-sky-600 inline-block"
              aria-hidden="true"
            />
            <span>Daily Low</span>
          </div>
        </div>
      </div>

      {/* Live readout HUD synchronized with hovered/focused day */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-display font-semibold text-slate-900">
            {activeDate.dayLabel}, {activeDate.dateLabel}
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-600">{activeCondition.label}</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
          <span className="text-orange-700 font-semibold">
            High: {formatTemp(activeDay.tempMax, unit, 1)}
          </span>
          <span className="text-sky-700 font-semibold">
            Low: {formatTemp(activeDay.tempMin, unit, 1)}
          </span>
          <span className="text-slate-600">
            Spread: {(convertTemp(activeDay.tempMax, unit) - convertTemp(activeDay.tempMin, unit)).toFixed(1)}°{unit}
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label="7-day high and low temperature trend chart"
          className="w-full min-w-[540px] h-auto select-none"
        >
          <defs>
            <linearGradient id="tempRangeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ea580c" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.10" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines */}
          {yTicks.map((tick) => (
            <g key={tick.value}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={svgWidth - padRight}
                y2={tick.y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[11px] font-mono tabular-nums"
              >
                {tick.value}°{unit}
              </text>
            </g>
          ))}

          {/* Range envelope */}
          <path d={bandPath} fill="url(#tempRangeFill)" />

          {/* Active crosshair */}
          <line
            x1={activeX}
            y1={padTop}
            x2={activeX}
            y2={svgHeight - padBottom}
            stroke="#94a3b8"
            strokeWidth="1"
            strokeDasharray="3 3"
          />

          {/* Curves */}
          <path
            d={highPath}
            fill="none"
            stroke="#ea580c"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d={lowPath}
            fill="none"
            stroke="#0284c7"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Data nodes and X-axis labels */}
          {points.map((p, idx) => {
            const x = getX(idx);
            const yHigh = getY(p.high);
            const yLow = getY(p.low);
            const isActive = idx === activeIdx;

            return (
              <g key={p.raw.date}>
                <circle
                  cx={x}
                  cy={yHigh}
                  r={isActive ? 5.5 : 3.5}
                  fill="#ffffff"
                  stroke="#ea580c"
                  strokeWidth={isActive ? 2.5 : 2}
                />
                <text
                  x={x}
                  y={yHigh - 10}
                  textAnchor="middle"
                  className={`text-[11px] font-mono tabular-nums ${
                    isActive ? 'fill-orange-700 font-bold' : 'fill-slate-700 font-medium'
                  }`}
                >
                  {Math.round(p.high)}°
                </text>

                <circle
                  cx={x}
                  cy={yLow}
                  r={isActive ? 5.5 : 3.5}
                  fill="#ffffff"
                  stroke="#0284c7"
                  strokeWidth={isActive ? 2.5 : 2}
                />
                <text
                  x={x}
                  y={yLow + 18}
                  textAnchor="middle"
                  className={`text-[11px] font-mono tabular-nums ${
                    isActive ? 'fill-sky-700 font-bold' : 'fill-slate-600 font-medium'
                  }`}
                >
                  {Math.round(p.low)}°
                </text>

                <text
                  x={x}
                  y={svgHeight - 18}
                  textAnchor="middle"
                  className={`text-[11px] font-medium ${
                    isActive ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                  }`}
                >
                  {p.labels.dayLabel}
                </text>
                <text
                  x={x}
                  y={svgHeight - 4}
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {p.labels.dateLabel}
                </text>

                {/* Invisible interactive column hit target */}
                <rect
                  x={Math.max(padLeft, x - plotW / Math.max((points.length - 1) * 2, 2))}
                  y={padTop}
                  width={
                    idx === 0 || idx === points.length - 1
                      ? plotW / Math.max((points.length - 1) * 2, 2)
                      : plotW / Math.max(points.length - 1, 1)
                  }
                  height={plotH + padBottom}
                  fill="transparent"
                  className="cursor-crosshair"
                  tabIndex={0}
                  role="button"
                  aria-label={`Inspect ${p.labels.dayLabel} ${p.labels.dateLabel}: High ${Math.round(p.high)}°, Low ${Math.round(p.low)}°`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onFocus={() => setHoveredIdx(idx)}
                  onClick={() => setHoveredIdx(idx)}
                />
              </g>
            );
          })}

          {/* Highlight ring on active points */}
          <circle
            cx={activeX}
            cy={activeHighY}
            r={8}
            fill="#ea580c"
            fillOpacity={0.14}
            pointerEvents="none"
          />
          <circle
            cx={activeX}
            cy={activeLowY}
            r={8}
            fill="#0284c7"
            fillOpacity={0.14}
            pointerEvents="none"
          />
        </svg>
      </div>
    </section>
  );
}
