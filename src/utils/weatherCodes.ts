import type { TempUnit, WeatherCategory } from '../types/weather';

export interface WeatherCodeInfo {
  label: string;
  shortLabel: string;
  category: WeatherCategory;
}

const WMO_CODES: Record<number, WeatherCodeInfo> = {
  0: { label: 'Clear Sky', shortLabel: 'Clear', category: 'clear' },
  1: { label: 'Mainly Clear', shortLabel: 'Mainly Clear', category: 'clear' },
  2: { label: 'Partly Cloudy', shortLabel: 'Partly Cloudy', category: 'cloudy' },
  3: { label: 'Overcast', shortLabel: 'Overcast', category: 'cloudy' },
  45: { label: 'Fog', shortLabel: 'Fog', category: 'fog' },
  48: { label: 'Depositing Rime Fog', shortLabel: 'Rime Fog', category: 'fog' },
  51: { label: 'Light Drizzle', shortLabel: 'Lt. Drizzle', category: 'drizzle' },
  53: { label: 'Moderate Drizzle', shortLabel: 'Drizzle', category: 'drizzle' },
  55: { label: 'Dense Drizzle', shortLabel: 'Dense Drizzle', category: 'drizzle' },
  56: { label: 'Light Freezing Drizzle', shortLabel: 'Frz. Drizzle', category: 'drizzle' },
  57: { label: 'Dense Freezing Drizzle', shortLabel: 'Frz. Drizzle', category: 'drizzle' },
  61: { label: 'Slight Rain', shortLabel: 'Light Rain', category: 'rain' },
  63: { label: 'Moderate Rain', shortLabel: 'Rain', category: 'rain' },
  65: { label: 'Heavy Rain', shortLabel: 'Heavy Rain', category: 'rain' },
  66: { label: 'Light Freezing Rain', shortLabel: 'Frz. Rain', category: 'rain' },
  67: { label: 'Heavy Freezing Rain', shortLabel: 'Frz. Rain', category: 'rain' },
  71: { label: 'Slight Snowfall', shortLabel: 'Light Snow', category: 'snow' },
  73: { label: 'Moderate Snowfall', shortLabel: 'Snow', category: 'snow' },
  75: { label: 'Heavy Snowfall', shortLabel: 'Heavy Snow', category: 'snow' },
  77: { label: 'Snow Grains', shortLabel: 'Snow Grains', category: 'snow' },
  80: { label: 'Slight Rain Showers', shortLabel: 'Showers', category: 'rain' },
  81: { label: 'Moderate Rain Showers', shortLabel: 'Rain Showers', category: 'rain' },
  82: { label: 'Violent Rain Showers', shortLabel: 'Heavy Showers', category: 'storm' },
  85: { label: 'Slight Snow Showers', shortLabel: 'Snow Showers', category: 'snow' },
  86: { label: 'Heavy Snow Showers', shortLabel: 'Heavy Snow', category: 'snow' },
  95: { label: 'Thunderstorm', shortLabel: 'Thunderstorm', category: 'storm' },
  96: { label: 'Thunderstorm with Slight Hail', shortLabel: 'Storm & Hail', category: 'storm' },
  99: { label: 'Thunderstorm with Heavy Hail', shortLabel: 'Severe Storm', category: 'storm' },
};

export function getWeatherCodeInfo(code: number): WeatherCodeInfo {
  return (
    WMO_CODES[code] ?? {
      label: 'Variable Conditions',
      shortLabel: 'Variable',
      category: 'cloudy',
    }
  );
}

export function isRainyCode(code: number): boolean {
  const cat = getWeatherCodeInfo(code).category;
  return cat === 'drizzle' || cat === 'rain' || cat === 'storm';
}

export function isStormCode(code: number): boolean {
  return getWeatherCodeInfo(code).category === 'storm';
}

export function convertTemp(celsius: number, unit: TempUnit): number {
  if (unit === 'F') {
    return (celsius * 9) / 5 + 32;
  }
  return celsius;
}

export function formatTemp(celsius: number, unit: TempUnit, decimals = 0): string {
  const val = convertTemp(celsius, unit);
  return `${val.toFixed(decimals)}°${unit}`;
}

export function formatTempValue(celsius: number, unit: TempUnit): string {
  return `${Math.round(convertTemp(celsius, unit))}°`;
}

export function formatWindSpeed(kmh: number, unit: TempUnit): string {
  if (unit === 'F') {
    const mph = kmh * 0.621371;
    return `${Math.round(mph)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

export function formatWindDirection(degrees: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(((degrees % 360) / 22.5)) % 16;
  return dirs[idx] ?? 'N';
}

export function formatCoordinates(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}° ${latDir}, ${Math.abs(lon).toFixed(2)}° ${lonDir}`;
}

export function formatForecastDate(isoDate: string, index: number): {
  dayLabel: string;
  dateLabel: string;
} {
  // Parse YYYY-MM-DD safely in UTC to avoid local browser timezone day shifts
  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const dateObj = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr)));

  const dayLabel =
    index === 0
      ? 'Today'
      : index === 1
        ? 'Tomorrow'
        : new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(dateObj);

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dateObj);

  return { dayLabel, dateLabel };
}

export function formatLocalTimeFromISO(isoString: string): string {
  // Open-Meteo returns YYYY-MM-DDTHH:mm in the location's local timezone
  const timePart = isoString.split('T')[1];
  if (!timePart) return isoString;
  const [hourStr, minStr] = timePart.split(':');
  const hour = Number(hourStr);
  const minute = Number(minStr);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return timePart;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
}
