import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { CountrySummary } from '../types.ts';

interface CountriesViewProps {
  countries: CountrySummary[];
  loading: boolean;
  navigate: (to: string) => void;
}

const REGION_ORDER = ['East Africa', 'Africa', 'Europe', 'Americas', 'Asia & Pacific', 'International'];

export function CountriesView({ countries, loading, navigate }: CountriesViewProps) {
  const [query, setQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<string>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return countries.filter((c) => {
      if (selectedRegion !== 'All' && c.region !== selectedRegion) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.code.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [countries, query, selectedRegion]);

  const grouped = useMemo(() => {
    const map = new Map<string, CountrySummary[]>();
    for (const region of REGION_ORDER) map.set(region, []);
    for (const c of filtered) {
      const list = map.get(c.region) || [];
      list.push(c);
      map.set(c.region, list);
    }
    return REGION_ORDER.map((region) => ({
      region,
      items: (map.get(region) || []).sort((a, b) => b.stationCount - a.stationCount),
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="border-b border-[#202430] pb-7 mb-8">
        <p className="text-xs font-mono text-emerald-400 tracking-wide">
          Global Index
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2">
          Radio Stations by Country
        </h1>
        <p className="text-sm sm:text-base text-zinc-400 mt-2 max-w-2xl">
          Every station on Ssegu lives inside its country hub. Pick a country below to browse its live stations and open each player page.
        </p>

        <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative w-full md:max-w-sm">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter countries..."
              aria-label="Filter countries"
              className="w-full h-11 pl-10 pr-4 bg-[#13151b] border border-[#242834] rounded-lg text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {['All', ...REGION_ORDER].map((region) => {
              const active = selectedRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setSelectedRegion(region)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-500 text-zinc-950 font-semibold'
                      : 'bg-[#13151b] text-zinc-300 border border-[#222633] hover:border-zinc-500 hover:text-white'
                  }`}
                >
                  {region}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-20 bg-[#13151b] border border-[#222633] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : grouped.length === 0 ? (
        <div className="bg-[#13151b] border border-[#222633] rounded-xl p-10 text-center">
          <p className="font-display text-xl text-white">No countries match "{query}"</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedRegion('All');
            }}
            className="mt-4 px-4 py-2 text-xs font-semibold text-zinc-950 bg-emerald-500 rounded-lg cursor-pointer"
          >
            Show All Countries
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {grouped.map((group) => (
            <section key={group.region}>
              <div className="flex items-baseline justify-between border-b border-[#202430] pb-3 mb-4">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                  {group.region}
                </h2>
                <span className="text-xs font-mono text-zinc-500 tabular-nums">
                  {group.items.length} {group.items.length === 1 ? 'country' : 'countries'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {group.items.map((country) => (
                  <button
                    key={country.code}
                    type="button"
                    onClick={() => navigate(`/country/${country.code}`)}
                    className="group bg-[#13151b] border border-[#222633] hover:border-emerald-500/60 hover:bg-[#171b24] rounded-xl p-4 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-zinc-500">{country.code}</div>
                      <div className="font-display text-base sm:text-lg font-semibold text-white truncate group-hover:text-emerald-400 transition-colors">
                        {country.name}
                      </div>
                      <div className="text-xs font-mono text-zinc-400 tabular-nums mt-0.5">
                        {country.stationCount.toLocaleString()} stations
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-emerald-400 shrink-0 transition-colors" />
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
