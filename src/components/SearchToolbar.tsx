import { useState, type FormEvent } from 'react';
import { Loader2, MapPin, Search, X } from 'lucide-react';
import type { GeocodingLocation } from '../types/weather';

interface SearchToolbarProps {
  activeCityName: string;
  matches: GeocodingLocation[];
  selectedLocationId?: number;
  isLoading: boolean;
  onSearch: (city: string) => void;
  onSelectMatch: (location: GeocodingLocation) => void;
}

const QUICK_TEST_CITIES = ['Kolkata', 'London', 'Tokyo', 'New York', 'Reykjavik'];

export function SearchToolbar({
  activeCityName,
  matches,
  selectedLocationId,
  isLoading,
  onSearch,
  onSelectMatch,
}: SearchToolbarProps) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSearch(query);
  };

  const handleQuickCity = (city: string) => {
    setQuery(city);
    onSearch(city);
  };

  return (
    <section
      aria-label="City weather search"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
    >
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any city worldwide (e.g., Kolkata, London, Tokyo)..."
            aria-label="City name"
            className="w-full min-h-11 pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-sky-600 focus:ring-2 focus:ring-sky-600/15 transition-colors"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search text"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center justify-center gap-2 min-h-11 px-6 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Loading Forecast</span>
            </>
          ) : (
            <span>Search Weather</span>
          )}
        </button>
      </form>

      <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Quick test cities:
          </span>
          {QUICK_TEST_CITIES.map((city) => {
            const isCurrent =
              activeCityName.toLowerCase() === city.toLowerCase();
            return (
              <button
                key={city}
                type="button"
                disabled={isLoading}
                onClick={() => handleQuickCity(city)}
                className={`min-h-9 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                  isCurrent
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>

        {matches.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>Matches:</span>
            {matches.slice(0, 3).map((loc) => {
              const isSelected = loc.id === selectedLocationId;
              const label = loc.admin1
                ? `${loc.name}, ${loc.admin1}, ${loc.country_code ?? loc.country}`
                : `${loc.name}, ${loc.country}`;
              return (
                <button
                  key={loc.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => onSelectMatch(loc)}
                  className={`px-2 py-1 rounded text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-sky-50 text-sky-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
