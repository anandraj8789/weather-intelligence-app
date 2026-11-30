import type {
  IntelligenceAdvisory,
  TempUnit,
  WeatherBundle,
} from '../types/weather';
import {
  formatForecastDate,
  formatTemp,
  formatWindDirection,
  formatWindSpeed,
  getWeatherCodeInfo,
  isRainyCode,
  isStormCode,
} from './weatherCodes';

export function generateWeatherSummary(
  bundle: WeatherBundle,
  unit: TempUnit
): string {
  const { location, current, daily } = bundle;
  const info = getWeatherCodeInfo(current.weatherCode);
  const today = daily[0];
  const windStr = formatWindSpeed(current.windSpeed, unit);
  const windDir = formatWindDirection(current.windDirection);
  const currentTemp = formatTemp(current.temperature, unit);
  const feelsLike = formatTemp(current.apparentTemperature, unit);

  const conditionPhrase = info.label.toLowerCase();
  const baseSentence = `${location.name} is currently experiencing ${conditionPhrase} at ${currentTemp} (feels like ${feelsLike}), with ${windStr} ${windDir} winds and ${current.humidity}% relative humidity.`;

  if (!today) {
    return baseSentence;
  }

  const highStr = formatTemp(today.tempMax, unit);
  const lowStr = formatTemp(today.tempMin, unit);
  const rainProb = today.precipitationProbabilityMax;

  let outlookClause = `Today's temperature ranges between ${lowStr} and ${highStr}`;
  if (rainProb >= 40 || today.precipitationSum >= 1) {
    outlookClause += ` with up to a ${rainProb}% chance of precipitation (${today.precipitationSum.toFixed(1)} mm expected).`;
  } else if (today.uvIndexMax >= 6) {
    outlookClause += ` under high daytime UV exposure (UV index ${today.uvIndexMax.toFixed(1)}).`;
  } else {
    outlookClause += ` with low precipitation risk (${rainProb}%).`;
  }

  return `${baseSentence} ${outlookClause}`;
}

export function generatePlanningAdvisories(
  bundle: WeatherBundle,
  unit: TempUnit
): IntelligenceAdvisory[] {
  const advisories: IntelligenceAdvisory[] = [];
  const { current, daily } = bundle;
  const today = daily[0];

  // 1. Storm & Severe Weather Avoidance
  const currentStorm =
    isStormCode(current.weatherCode) || current.windGusts >= 55 || current.windSpeed >= 45;
  const stormDays = daily
    .map((day, idx) => ({ day, idx }))
    .filter(
      ({ day }) =>
        isStormCode(day.weatherCode) || day.windSpeedMax >= 50 || day.precipitationSum >= 25
    );

  if (currentStorm) {
    advisories.push({
      id: 'storm-active',
      tone: 'storm',
      statusLabel: 'Severe Weather Alert',
      title: 'Avoid outdoor activities during active storm conditions',
      guidance:
        'Storm cells or high wind gusts are affecting the area. Postpone exposed outdoor plans, stay clear of open water or tall trees, and monitor local weather updates.',
      metricContext: `${getWeatherCodeInfo(current.weatherCode).label} · Gusts ${formatWindSpeed(current.windGusts, unit)}`,
    });
  } else if (stormDays.length > 0) {
    const dayNames = stormDays
      .slice(0, 3)
      .map(({ day, idx }) => formatForecastDate(day.date, idx).dayLabel)
      .join(', ');
    const peakDay = stormDays[0].day;
    advisories.push({
      id: 'storm-forecast',
      tone: 'storm',
      statusLabel: 'Storm Precaution',
      title: `Avoid outdoor activities on ${dayNames}`,
      guidance:
        'Forecast models indicate thunderstorm activity or strong wind gusts ahead. Reschedule outdoor errands, hikes, or open-air events to calmer days in the week.',
      metricContext: `${getWeatherCodeInfo(peakDay.weatherCode).label} · Peak winds ${formatWindSpeed(peakDay.windSpeedMax, unit)}`,
    });
  }

  // 2. Umbrella & Rain Advisory
  const rainToday =
    isRainyCode(current.weatherCode) ||
    current.precipitation > 0 ||
    (today ? today.precipitationProbabilityMax >= 35 || today.precipitationSum >= 0.5 : false);

  const upcomingRainDays = daily
    .map((day, idx) => ({ day, idx }))
    .filter(
      ({ day }) =>
        isRainyCode(day.weatherCode) ||
        day.precipitationProbabilityMax >= 45 ||
        day.precipitationSum >= 1
    );

  if (rainToday && today) {
    advisories.push({
      id: 'umbrella-today',
      tone: 'rain',
      statusLabel: 'Rain Advisory',
      title: 'Carry an umbrella before heading out',
      guidance:
        'Rain or wet showers are active or highly probable today. Pack a compact umbrella, wear water-resistant footwear, and allow extra transit time.',
      metricContext: `${today.precipitationProbabilityMax}% rain chance · ${today.precipitationSum.toFixed(1)} mm expected`,
    });
  } else if (upcomingRainDays.length > 0) {
    const firstRain = upcomingRainDays[0];
    const rainLabels = upcomingRainDays
      .slice(0, 3)
      .map(({ day, idx }) => formatForecastDate(day.date, idx).dayLabel)
      .join(', ');
    advisories.push({
      id: 'umbrella-upcoming',
      tone: 'rain',
      statusLabel: 'Rain Watch',
      title: `Keep an umbrella ready for ${rainLabels}`,
      guidance:
        'Conditions are dry right now, but measurable rainfall is expected later in the 7-day forecast. Plan commuting and outdoor gear accordingly.',
      metricContext: `Up to ${firstRain.day.precipitationProbabilityMax}% chance · ${firstRain.day.precipitationSum.toFixed(1)} mm`,
    });
  }

  // 3. Hydration Reminder (High Temperature)
  const peakTempC = Math.max(
    current.temperature,
    current.apparentTemperature,
    ...daily.slice(0, 3).map((d) => Math.max(d.tempMax, d.apparentTempMax))
  );
  const hotToday =
    current.temperature >= 27 ||
    current.apparentTemperature >= 29 ||
    (today ? today.tempMax >= 28 || today.apparentTempMax >= 30 : false);

  if (hotToday) {
    const extremeHeat = peakTempC >= 35;
    advisories.push({
      id: 'hydration-high',
      tone: 'heat',
      statusLabel: extremeHeat ? 'High Heat Stress' : 'Hydration Reminder',
      title: extremeHeat
        ? 'Hydrate frequently and limit midday sun exposure'
        : 'Carry water and stay hydrated throughout the day',
      guidance: extremeHeat
        ? 'Elevated temperatures and heat index increase dehydration risk. Drink water regularly, wear breathable light fabrics, and schedule strenuous activity for early morning or evening.'
        : 'Warm daytime temperatures increase fluid loss even during light activity. Keep a water bottle on hand and take shaded breaks around midday.',
      metricContext: `Feels like ${formatTemp(Math.max(current.apparentTemperature, today?.apparentTempMax ?? current.apparentTemperature), unit)} · High ${formatTemp(today?.tempMax ?? current.temperature, unit)}`,
    });
  } else if (peakTempC >= 26) {
    const warmestDay = daily.slice(0, 4).reduce((best, cur) =>
      cur.tempMax > best.tempMax ? cur : best
    );
    const warmestIdx = daily.findIndex((d) => d.date === warmestDay.date);
    advisories.push({
      id: 'hydration-upcoming',
      tone: 'heat',
      statusLabel: 'Hydration Reminder',
      title: `Plan extra hydration for ${formatForecastDate(warmestDay.date, warmestIdx).dayLabel}`,
      guidance:
        'Warmer afternoons are ahead in the short-term forecast. Carry water if you will be outdoors for extended periods.',
      metricContext: `Forecast peak ${formatTemp(warmestDay.tempMax, unit)}`,
    });
  }

  // 4. Cold / Layering or UV / Optimal Window so planning panel is always rich & helpful
  const minWeekTemp = Math.min(...daily.map((d) => d.tempMin));
  if (current.temperature <= 11 || (today && today.tempMin <= 8)) {
    advisories.push({
      id: 'cold-layering',
      tone: 'cold',
      statusLabel: 'Thermal Comfort',
      title: 'Dress in warm, wind-resistant layers',
      guidance:
        'Cool temperatures and brisk air mean morning and evening commutes will feel chilly. A warm outer jacket and scarf are recommended.',
      metricContext: `Current ${formatTemp(current.temperature, unit)} · 7-day low ${formatTemp(minWeekTemp, unit)}`,
    });
  }

  if (today && today.uvIndexMax >= 6) {
    advisories.push({
      id: 'uv-protection',
      tone: 'uv',
      statusLabel: 'UV Exposure',
      title: 'Apply SPF 30+ sunscreen and wear sunglasses',
      guidance:
        'Solar radiation peaks between 10:00 AM and 4:00 PM. Seek shade during midday hours and protect exposed skin.',
      metricContext: `Peak UV Index ${today.uvIndexMax.toFixed(1)}`,
    });
  }

  // Highlight calm/optimal outdoor window if available
  const calmDays = daily
    .map((day, idx) => ({ day, idx }))
    .filter(
      ({ day }) =>
        !isStormCode(day.weatherCode) &&
        !isRainyCode(day.weatherCode) &&
        day.precipitationProbabilityMax < 30 &&
        day.windSpeedMax < 30 &&
        day.tempMax >= 12 &&
        day.tempMax <= 29
    );

  if (calmDays.length > 0 && advisories.length < 4) {
    const bestNames = calmDays
      .slice(0, 3)
      .map(({ day, idx }) => formatForecastDate(day.date, idx).dayLabel)
      .join(', ');
    advisories.push({
      id: 'optimal-window',
      tone: 'optimal',
      statusLabel: 'Favorable Window',
      title: `Best outdoor conditions: ${bestNames}`,
      guidance:
        'Mild temperatures, low rain probability, and manageable winds create ideal conditions for travel, outdoor exercise, or errands.',
      metricContext: `${calmDays.length} of 7 days rated comfortable`,
    });
  }

  // Fallback if somehow fewer than 2 advisories (e.g. mild dry weather)
  if (advisories.length === 0) {
    advisories.push({
      id: 'steady-conditions',
      tone: 'optimal',
      statusLabel: 'Steady Outlook',
      title: 'Conditions are calm with no weather disruptions expected',
      guidance:
        'No rain, severe storms, or extreme heat are detected right now. Standard daily attire and hydration are sufficient.',
      metricContext: `Current ${formatTemp(current.temperature, unit)} · Wind ${formatWindSpeed(current.windSpeed, unit)}`,
    });
  }

  return advisories;
}
