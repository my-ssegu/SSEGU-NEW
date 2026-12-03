import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, LayoutGrid, List, Search } from 'lucide-react';
import { StationCard } from './StationCard.tsx';
import type { CountrySummary, RadioStation } from '../types.ts';

interface CountryPageViewProps {
  countryCode: string;
  countries: CountrySummary[];
  navigate: (to: string) => void;
}

export function CountryPageView({ countryCode, countries, navigate }: CountryPageViewProps) {
  const upperCode = countryCode.toUpperCase();
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const countryInfo = useMemo(
    () => countries.find((c) => c.code === upperCode),
    [countries, upperCode]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setSelectedTag('All');
    setQuery('');

    fetch(`/radio/api/stations?country=${encodeURIComponent(upperCode)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed');
        return res.json();
      })
      .then((data) => {
        if (!cancelled) {
          setStations(Array.isArray(data.stations) ? data.stations : []);
        }
      })
      .catch(() => {
        if (!cancelled) setError('Unable to load stations for this country.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [upperCode]);

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of stations) {
      for (const t of s.tags) {
        if (t && t !== 'Live Radio') {
          counts.set(t, (counts.get(t) || 0) + 1);
        }
      }
    }
    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 7)
      .map(([tag]) => tag);
    return ['All', ...sorted];
  }, [stations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stations.filter((s) => {
      if (selectedTag !== 'All' && !s.tags.includes(selectedTag)) return false;
      if (
        q &&
        !s.displayName.toLowerCase().includes(q) &&
        !(s.city && s.city.toLowerCase().includes(q)) &&
        !(s.frequency && s.frequency.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [stations, selectedTag, query]);

  const countryTitle = countryInfo?.name || stations[0]?.country || upperCode;
  const countryRegion = countryInfo?.region || stations[0]?.region || 'Broadcast Edition';

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="mb-5">
        <button
          type="button"
          onClick={() => navigate('/countries')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Countries</span>
        </button>
      </div>

      <header className="bg-[#13151b] border border-[#222633] rounded-2xl p-6 sm:p-8 mb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-mono text-emerald-400 tracking-wide">
              {countryRegion} · {upperCode}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mt-2">
              {countryTitle} Radio Stations
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 mt-2 max-w-2xl">
              Tap any station to open its dedicated player page, view broadcast details, and listen live.
            </p>
          </div>

          <div className="text-left md:text-right shrink-0">
            <div className="font-mono text-2xl font-semibold text-white tabular-nums">
              {loading ? '—' : stations.length}
            </div>
            <div className="text-xs text-zinc-400">verified live stations</div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-[#202430] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative w-full lg:max-w-sm">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search stations in ${countryTitle}...`}
              aria-label={`Search stations in ${countryTitle}`}
              className="w-full h-11 pl-10 pr-4 bg-[#0d0f14] border border-[#242834] rounded-lg text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            {topTags.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {topTags.map((tag) => {
                  const active = selectedTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(tag)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-zinc-950 font-semibold'
                          : 'bg-[#1a1d26] text-zinc-300 hover:text-white'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center bg-[#0d0f14] border border-[#242834] rounded-lg p-1 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`w-8 h-8 rounded flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'grid' ? 'bg-[#222736] text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`w-8 h-8 rounded flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'list' ? 'bg-[#222736] text-white' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {error && (
        <div className="bg-[#13151b] border border-[#222633] rounded-xl p-10 text-center">
          <p className="text-sm text-zinc-300">{error}</p>
        </div>
      )}

      {!error && loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="bg-[#13151b] border border-[#222633] rounded-xl p-5 h-36 animate-pulse" />
          ))}
        </div>
      )}

      {!error && !loading && filtered.length === 0 && (
        <div className="bg-[#13151b] border border-[#222633] rounded-xl p-10 text-center">
          <p className="font-display text-xl text-white">No stations found</p>
          <p className="text-sm text-zinc-400 mt-1">Try adjusting your search or filter.</p>
        </div>
      )}

      {!error && !loading && filtered.length > 0 && (
        <div
          className={
            viewMode === 'list'
              ? 'space-y-2.5'
              : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
          }
        >
          {filtered.map((station) => (
            <StationCard
              key={station.id}
              station={station}
              navigate={navigate}
              layout={viewMode}
            />
          ))}
        </div>
      )}
    </main>
  );
}
