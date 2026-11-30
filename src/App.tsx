import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { CurrentWeatherHero } from './components/CurrentWeatherHero';
import { ForecastGrid } from './components/ForecastGrid';
import { PlanningIntelligence } from './components/PlanningIntelligence';
import { SearchToolbar } from './components/SearchToolbar';
import { TemperatureTrendChart } from './components/TemperatureTrendChart';
import { TopBar } from './components/TopBar';
import {
  fetchForecastForLocation,
  fetchWeatherByCityName,
  WeatherServiceError,
} from './services/openMeteo';
import type { GeocodingLocation, TempUnit, WeatherBundle } from './types/weather';

const STORAGE_CITY_KEY = 'strata_weather_last_city';
const STORAGE_UNIT_KEY = 'strata_weather_unit';
const DEFAULT_CITY = 'Kolkata';

function getInitialUnit(): TempUnit {
  try {
    const saved = localStorage.getItem(STORAGE_UNIT_KEY);
    return saved === 'F' ? 'F' : 'C';
  } catch {
    return 'C';
  }
}

function getInitialCity(): string {
  try {
    const saved = localStorage.getItem(STORAGE_CITY_KEY);
    return saved && saved.trim().length > 1 ? saved : DEFAULT_CITY;
  } catch {
    return DEFAULT_CITY;
  }
}

export default function App() {
  const [unit, setUnit] = useState<TempUnit>(getInitialUnit);
  const [weather, setWeather] = useState<WeatherBundle | null>(null);
  const [matches, setMatches] = useState<GeocodingLocation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadCity = useCallback(async (cityName: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const result = await fetchWeatherByCityName(cityName, controller.signal);
      setWeather(result.bundle);
      setMatches(result.matches);
      try {
        localStorage.setItem(STORAGE_CITY_KEY, result.bundle.location.name);
      } catch {
        // Ignore storage write issues
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (err instanceof WeatherServiceError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(
          'An unexpected error occurred while fetching weather data. Please try again.'
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  const handleSelectMatch = useCallback(async (location: GeocodingLocation) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const bundle = await fetchForecastForLocation(location, controller.signal);
      setWeather(bundle);
      try {
        localStorage.setItem(STORAGE_CITY_KEY, bundle.location.name);
      } catch {
        // Ignore storage write issues
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      if (err instanceof WeatherServiceError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load forecast for the selected location.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadCity(getInitialCity());
    return () => {
      abortRef.current?.abort();
    };
  }, [loadCity]);

  const handleToggleUnit = () => {
    setUnit((prev) => {
      const next: TempUnit = prev === 'C' ? 'F' : 'C';
      try {
        localStorage.setItem(STORAGE_UNIT_KEY, next);
      } catch {
        // Ignore storage write issues
      }
      return next;
    });
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar unit={unit} onToggleUnit={handleToggleUnit} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        <SearchToolbar
          activeCityName={weather?.location.name ?? ''}
          matches={matches}
          selectedLocationId={weather?.location.id}
          isLoading={isLoading}
          onSearch={loadCity}
          onSelectMatch={handleSelectMatch}
        />

        {errorMessage && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="w-5 h-5 text-rose-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-sm font-semibold text-rose-900">
                  Unable to retrieve weather forecast
                </h2>
                <p className="mt-1 text-sm text-rose-800">{errorMessage}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => loadCity('Kolkata')}
                className="min-h-9 px-3.5 py-1.5 text-xs font-semibold text-rose-900 bg-white hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Try Kolkata
              </button>
              <button
                type="button"
                onClick={() => loadCity('London')}
                className="min-h-9 px-3.5 py-1.5 text-xs font-semibold text-rose-900 bg-white hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Try London
              </button>
            </div>
          </div>
        )}

        {isLoading && !weather && (
          <div
            aria-live="polite"
            aria-busy="true"
            className="space-y-6 animate-pulse"
          >
            <div className="bg-white border border-slate-200 rounded-xl p-8 h-64 flex flex-col justify-between">
              <div className="h-4 w-56 bg-slate-200 rounded" />
              <div className="h-14 w-44 bg-slate-200 rounded" />
              <div className="h-4 w-full max-w-xl bg-slate-100 rounded" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="h-36 bg-white border border-slate-200 rounded-xl" />
              <div className="h-36 bg-white border border-slate-200 rounded-xl" />
              <div className="h-36 bg-white border border-slate-200 rounded-xl" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className="h-44 bg-white border border-slate-200 rounded-xl"
                />
              ))}
            </div>
          </div>
        )}

        {weather && (
          <div
            className={`space-y-8 transition-opacity duration-150 ${
              isLoading ? 'opacity-60 pointer-events-none' : 'opacity-100'
            }`}
          >
            <CurrentWeatherHero weather={weather} unit={unit} />
            <PlanningIntelligence weather={weather} unit={unit} />
            <ForecastGrid daily={weather.daily} unit={unit} />
            <TemperatureTrendChart daily={weather.daily} unit={unit} />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Strata Weather · Forecast &amp; geocoding data provided by{' '}
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-slate-800"
            >
              Open-Meteo
            </a>
          </div>

          {weather && (
            <button
              type="button"
              onClick={() => handleSelectMatch(weather.location)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 font-medium cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh {weather.location.name}</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
