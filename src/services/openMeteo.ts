import type { GeocodingLocation, WeatherBundle, ForecastDay } from '../types/weather';

const GEOCODING_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_ENDPOINT = 'https://api.open-meteo.com/v1/forecast';

interface OpenMeteoGeoResponse {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    elevation?: number;
    country?: string;
    country_code?: string;
    admin1?: string;
    timezone?: string;
  }>;
  error?: boolean;
  reason?: string;
}

interface OpenMeteoForecastResponse {
  latitude: number;
  longitude: number;
  utc_offset_seconds: number;
  timezone: string;
  timezone_abbreviation: string;
  current?: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number;
    precipitation: number;
    weather_code: number;
    cloud_cover: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m?: number;
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    apparent_temperature_max: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    uv_index_max: number[];
    sunrise: string[];
    sunset: string[];
  };
  error?: boolean;
  reason?: string;
}

export class WeatherServiceError extends Error {
  public readonly code: 'EMPTY_QUERY' | 'CITY_NOT_FOUND' | 'NETWORK_ERROR' | 'API_ERROR';

  constructor(
    message: string,
    code: 'EMPTY_QUERY' | 'CITY_NOT_FOUND' | 'NETWORK_ERROR' | 'API_ERROR'
  ) {
    super(message);
    this.name = 'WeatherServiceError';
    this.code = code;
  }
}

export async function searchCities(
  query: string,
  signal?: AbortSignal
): Promise<GeocodingLocation[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new WeatherServiceError(
      'Please enter a city name to search (for example, Kolkata or London).',
      'EMPTY_QUERY'
    );
  }

  if (trimmed.length < 2) {
    throw new WeatherServiceError(
      'Please enter at least 2 characters for a city search.',
      'EMPTY_QUERY'
    );
  }

  const url = new URL(GEOCODING_ENDPOINT);
  url.searchParams.set('name', trimmed);
  url.searchParams.set('count', '5');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  let response: Response;
  try {
    response = await fetch(url.toString(), { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new WeatherServiceError(
      'Unable to reach Open-Meteo Geocoding service. Please check your internet connection and try again.',
      'NETWORK_ERROR'
    );
  }

  if (!response.ok) {
    throw new WeatherServiceError(
      `Geocoding lookup failed (HTTP ${response.status}). Please try again shortly.`,
      'API_ERROR'
    );
  }

  const data: OpenMeteoGeoResponse = await response.json();

  if (data.error) {
    throw new WeatherServiceError(
      data.reason || 'Geocoding service returned an error.',
      'API_ERROR'
    );
  }

  if (!data.results || data.results.length === 0) {
    throw new WeatherServiceError(
      `No matching city found for "${trimmed}". Please check the spelling or try a city like Kolkata or London.`,
      'CITY_NOT_FOUND'
    );
  }

  return data.results.map((item) => ({
    id: item.id,
    name: item.name,
    latitude: item.latitude,
    longitude: item.longitude,
    elevation: item.elevation,
    country: item.country ?? 'Unknown',
    country_code: item.country_code,
    admin1: item.admin1,
    timezone: item.timezone,
  }));
}

export async function fetchForecastForLocation(
  location: GeocodingLocation,
  signal?: AbortSignal
): Promise<WeatherBundle> {
  const url = new URL(FORECAST_ENDPOINT);
  url.searchParams.set('latitude', location.latitude.toString());
  url.searchParams.set('longitude', location.longitude.toString());
  url.searchParams.set(
    'current',
    [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'cloud_cover',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
    ].join(',')
  );
  url.searchParams.set(
    'daily',
    [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'apparent_temperature_max',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'uv_index_max',
      'sunrise',
      'sunset',
    ].join(',')
  );
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '7');

  let response: Response;
  try {
    response = await fetch(url.toString(), { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new WeatherServiceError(
      'Unable to reach Open-Meteo Forecast service. Please check your connection and try again.',
      'NETWORK_ERROR'
    );
  }

  if (!response.ok) {
    throw new WeatherServiceError(
      `Weather forecast request failed (HTTP ${response.status}).`,
      'API_ERROR'
    );
  }

  const data: OpenMeteoForecastResponse = await response.json();

  if (data.error || !data.current || !data.daily) {
    throw new WeatherServiceError(
      data.reason || 'Weather forecast data was incomplete for this location.',
      'API_ERROR'
    );
  }

  const daily: ForecastDay[] = data.daily.time.map((date, idx) => ({
    date,
    weatherCode: data.daily!.weather_code[idx] ?? 0,
    tempMax: data.daily!.temperature_2m_max[idx] ?? 0,
    tempMin: data.daily!.temperature_2m_min[idx] ?? 0,
    apparentTempMax: data.daily!.apparent_temperature_max[idx] ?? data.daily!.temperature_2m_max[idx] ?? 0,
    precipitationSum: data.daily!.precipitation_sum[idx] ?? 0,
    precipitationProbabilityMax: data.daily!.precipitation_probability_max[idx] ?? 0,
    windSpeedMax: data.daily!.wind_speed_10m_max[idx] ?? 0,
    uvIndexMax: data.daily!.uv_index_max[idx] ?? 0,
    sunrise: data.daily!.sunrise[idx] ?? '',
    sunset: data.daily!.sunset[idx] ?? '',
  }));

  return {
    location,
    timezone: data.timezone,
    timezoneAbbreviation: data.timezone_abbreviation,
    utcOffsetSeconds: data.utc_offset_seconds,
    current: {
      time: data.current.time,
      temperature: data.current.temperature_2m,
      apparentTemperature: data.current.apparent_temperature,
      humidity: data.current.relative_humidity_2m,
      isDay: data.current.is_day === 1,
      precipitation: data.current.precipitation,
      weatherCode: data.current.weather_code,
      cloudCover: data.current.cloud_cover,
      windSpeed: data.current.wind_speed_10m,
      windDirection: data.current.wind_direction_10m,
      windGusts: data.current.wind_gusts_10m ?? data.current.wind_speed_10m,
    },
    daily,
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchWeatherByCityName(
  cityName: string,
  signal?: AbortSignal
): Promise<{ bundle: WeatherBundle; matches: GeocodingLocation[] }> {
  const matches = await searchCities(cityName, signal);
  const primary = matches[0];
  const bundle = await fetchForecastForLocation(primary, signal);
  return { bundle, matches };
}
