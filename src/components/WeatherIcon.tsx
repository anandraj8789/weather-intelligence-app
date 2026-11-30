import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import { getWeatherCodeInfo } from '../utils/weatherCodes';

interface WeatherIconProps {
  code: number;
  isDay?: boolean;
  className?: string;
}

export function WeatherIcon({
  code,
  isDay = true,
  className = 'w-6 h-6',
}: WeatherIconProps) {
  const { category } = getWeatherCodeInfo(code);

  switch (category) {
    case 'clear':
      return isDay ? (
        <Sun className={`${className} text-amber-500`} aria-hidden="true" />
      ) : (
        <Moon className={`${className} text-indigo-500`} aria-hidden="true" />
      );
    case 'cloudy':
      if (code === 2 && isDay) {
        return <CloudSun className={`${className} text-amber-500`} aria-hidden="true" />;
      }
      return <Cloud className={`${className} text-slate-500`} aria-hidden="true" />;
    case 'fog':
      return <CloudFog className={`${className} text-slate-500`} aria-hidden="true" />;
    case 'drizzle':
      return <CloudDrizzle className={`${className} text-sky-600`} aria-hidden="true" />;
    case 'rain':
      return <CloudRain className={`${className} text-blue-600`} aria-hidden="true" />;
    case 'snow':
      return <CloudSnow className={`${className} text-cyan-600`} aria-hidden="true" />;
    case 'storm':
      return <CloudLightning className={`${className} text-rose-600`} aria-hidden="true" />;
    default:
      return <Cloud className={`${className} text-slate-500`} aria-hidden="true" />;
  }
}
