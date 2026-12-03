import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock, Compass, Globe, LayoutGrid, List, Play, Radio, Search } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext.tsx';
import { StationCard } from './StationCard.tsx';
import type { CountrySummary, RadioStation } from '../types.ts';

interface HomeViewProps {
  navigate: (to: string) => void;
  countries: CountrySummary[];
  initialStations: RadioStation[];
  loadingInitial: boolean;
  globalSearch: string;
  onGlobalSearch: (q: string) => void;
}

const FEATURED_COUNTRY_TABS = [
  { code: 'UG', label: 'Uganda' },
  { code: 'KE', label: 'Kenya' },
  { code: 'TZ', label: 'Tanzania' },
  { code: 'RW', label: 'Rwanda' },
  { code: 'NG', label: 'Nigeria' },
  { code: 'ZA', label: 'South Africa' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'US', label: 'United States' },
  { code: 'JM', label: 'Jamaica' },
  { code: 'ALL', label: 'Global Mix' },
];

const GENRE_FILTERS = ['All', 'News', 'Music', 'Talk', 'Gospel', 'Sports', 'Hits'];

export function HomeView({
  navigate,
  countries,
  initialStations,
  loadingInitial,
  globalSearch,
  onGlobalSearch,
}: HomeViewProps) {
  const { playStation, recentStations } = usePlayer();
  const [selectedCountry, setSelectedCountry] = useState<string>('UG');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [stations, setStations] = useState<RadioStation[]>(initialStations);
  const [loading, setLoading] = useState<boolean>(loadingInitial);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedCountry === 'UG' && initialStations.length > 0 && !globalSearch) {
      setStations(initialStations);
      setLoading(false);
    }
  }, [initialStations, selectedCountry, globalSearch]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set('country', globalSearch.trim() && selectedCountry === 'UG' ? 'ALL' : selectedCountry);
        if (globalSearch.trim()) params.set('q', globalSearch.trim());
        const res = await fetch(`/radio/api/stations?${params.toString()}`);
        if (!res.ok) throw new Error('Failed to load stations');
        const data = await res.json();
        if (!cancelled) {
          setStations(Array.isArray(data.stations) ? data.stations : []);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to reach the broadcast directory right now.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, globalSearch ? 240 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [selectedCountry, globalSearch]);

  const filteredStations = useMemo(() => {
    if (selectedGenre === 'All') return stations;
    const g = selectedGenre.toLowerCase();
    return stations.filter(
      (s) =>
        s.tags.some((t) => t.toLowerCase().includes(g)) ||
        s.displayName.toLowerCase().includes(g)
    );
  }, [stations, selectedGenre]);

  const spotlightStation = initialStations[0] || stations[0] || null;

  const countryMap = useMemo(() => {
    const map = new Map<string, CountrySummary>();
    countries.forEach((c) => map.set(c.code, c));
    return map;
  }, [countries]);

  const quickActions = [
    {
      title: 'Uganda FM',
      subtitle: `${countryMap.get('UG')?.stationCount || 140} live feeds`,
      icon: Radio,
      action: () => navigate('/country/UG'),
    },
    {
      title: 'East Africa',
      subtitle: 'UG · KE · TZ · RW',
      icon: Compass,
      action: () => navigate('/country/KE'),
    },
    {
      title: 'All Countries',
      subtitle: `${countries.length || 230}+ nations`,
      icon: Globe,
      action: () => navigate('/countries'),
    },
    {
      title: 'Recent Dial',
      subtitle: `${recentStations.length} played`,
      icon: Clock,
      action: () => navigate('/recent'),
    },
  ];

  const countrySpotlights = [
    {
      code: 'UG',
      title: 'Uganda',
      subtitle: 'Kampala, Mbarara, Gulu & Jinja broadcasts',
      image: '/radio/src/assets/images/uganda_kampala_skyline_1796301544229.jpg',
      alt: 'Kampala skyline across green hills at golden hour',
      count: countryMap.get('UG')?.stationCount || 140,
    },
    {
      code: 'KE',
      title: 'Kenya',
      subtitle: 'Nairobi urban hits & Mombasa coastal radio',
      image: '/radio/src/assets/images/east_africa_broadcast_1796301543682.jpg',
      alt: 'East African vinyl listening room and broadcast monitors',
      count: countryMap.get('KE')?.stationCount || 50,
    },
    {
      code: 'GB',
      title: 'United Kingdom',
      subtitle: 'London talk, news & global networks',
      image: '/radio/src/assets/images/global_shortwave_tuner_1796301544717.jpg',
      alt: 'Brushed aluminum FM radio receiver dial on stone desk',
      count: countryMap.get('GB')?.stationCount || 1800,
    },
  ];

  return (
    <main className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10 max-w-[1440px] mx-auto">
      {/* Mobile Quick Search Bar */}
      <div className="sm:hidden relative">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={globalSearch}
          onChange={(e) => onGlobalSearch(e.target.value)}
          placeholder="Search stations or countries..."
          aria-label="Search stations"
          className="w-full h-11 pl-10 pr-4 bg-[#13151b] border border-[#242834] rounded-lg text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
        />
      </div>

      {/* Super-App Quick Action Launchers */}
      <section aria-label="Quick Launch">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickActions.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={item.action}
                className="group bg-[#13151b] border border-[#222633] hover:border-emerald-500/60 hover:bg-[#171b24] rounded-xl p-4 text-left flex items-center gap-3.5 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-lg bg-[#1c202b] border border-[#2a2f3d] flex items-center justify-center text-emerald-400 shrink-0 group-hover:bg-emerald-500 group-hover:text-zinc-950 transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-sm sm:text-base font-semibold text-white truncate">
                    {item.title}
                  </div>
                  <div className="text-xs font-mono text-zinc-400 tabular-nums truncate mt-0.5">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Super-App Live Stage */}
      <section className="bg-[#13151b] border border-[#222633] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs font-mono text-emerald-400 tracking-wide">
              Featured Broadcast · {spotlightStation?.country || 'Uganda'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.08] mt-3 max-w-xl">
              Every radio station, one live hub.
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed mt-4 max-w-xl">
              Stream FM and digital broadcasts across Uganda, East Africa, and worldwide countries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {spotlightStation && (
              <button
                type="button"
                onClick={() => {
                  playStation(spotlightStation);
                  navigate(`/station/${spotlightStation.countryCode.toLowerCase()}/${spotlightStation.slug}`);
                }}
                className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-semibold text-zinc-950 bg-emerald-500 hover:bg-emerald-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play {spotlightStation.displayName}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/countries')}
              className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-white bg-[#1b1f2a] hover:bg-[#242937] border border-[#2b3142] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Explore Countries</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[340px] bg-zinc-900 overflow-hidden">
          <img
            src="/radio/src/assets/images/ssegu_hero_studio_1796301544094.jpg"
            alt="Independent FM radio studio desk with analog mixing console and condenser microphone"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0b0e]/85 via-[#0a0b0e]/25 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-zinc-200">
            <span className="font-medium">Kampala & Global Feeds</span>
            <span className="font-mono text-zinc-300 tabular-nums">
              {initialStations.length || 140}+ UG Live
            </span>
          </div>
        </div>
      </section>

      {/* Country Editions Grid */}
      <section>
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            Country Editions
          </h2>
          <button
            type="button"
            onClick={() => navigate('/countries')}
            className="text-xs font-medium text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            All {countries.length || 230}+ countries →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {countrySpotlights.map((edition) => (
            <button
              key={edition.code}
              type="button"
              onClick={() => navigate(`/country/${edition.code}`)}
              className="group text-left bg-[#13151b] border border-[#222633] hover:border-zinc-500 rounded-xl overflow-hidden transition-colors flex flex-col cursor-pointer"
            >
              <div className="aspect-[4/3] w-full bg-zinc-900 overflow-hidden relative">
                <img
                  src={edition.image}
                  alt={edition.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#13151b] via-transparent to-transparent opacity-80" />
              </div>
              <div className="p-4 -mt-3 relative">
                <div className="text-xs font-mono text-emerald-400 tabular-nums">
                  {edition.code} · {edition.count.toLocaleString()} stations
                </div>
                <h3 className="font-display text-lg font-semibold text-white mt-1 group-hover:text-emerald-400 transition-colors">
                  {edition.title}
                </h3>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{edition.subtitle}</p>
              </div>
            </button>
          ))}

          {/* Regional Nations Directory Card */}
          <div className="bg-[#13151b] border border-[#222633] rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="text-xs font-mono text-zinc-400">More Countries</div>
              <h3 className="font-display text-lg font-semibold text-white mt-1">
                Regional Hubs
              </h3>

              <div className="mt-3 divide-y divide-[#202430]">
                {[
                  { code: 'TZ', name: 'Tanzania' },
                  { code: 'RW', name: 'Rwanda' },
                  { code: 'NG', name: 'Nigeria' },
                  { code: 'ZA', name: 'South Africa' },
                  { code: 'JM', name: 'Jamaica' },
                ].map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => navigate(`/country/${c.code}`)}
                    className="w-full py-2.5 flex items-center justify-between text-sm text-zinc-300 hover:text-emerald-400 transition-colors cursor-pointer"
                  >
                    <span className="font-medium">{c.name}</span>
                    <span className="font-mono text-xs text-zinc-500 tabular-nums">
                      {(countryMap.get(c.code)?.stationCount ?? '—').toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/countries')}
              className="mt-4 text-xs font-semibold text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Browse full country list</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Station Directory Feed */}
      <section>
        <div className="flex flex-col gap-4 border-b border-[#202430] pb-5 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                {globalSearch.trim()
                  ? `Search: "${globalSearch.trim()}"`
                  : `${FEATURED_COUNTRY_TABS.find((t) => t.code === selectedCountry)?.label || selectedCountry} Stations`}
              </h2>
              <p className="text-xs font-mono text-zinc-400 tabular-nums mt-1">
                {loading ? 'Loading live streams...' : `${filteredStations.length} stations ready`}
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {selectedCountry !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => navigate(`/country/${selectedCountry}`)}
                  className="px-3 py-2 text-xs font-medium text-emerald-400 bg-[#13151b] border border-[#242834] hover:border-emerald-500/50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open Country Page
                </button>
              )}

              <div className="flex items-center bg-[#13151b] border border-[#242834] rounded-lg p-1">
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

          {/* Country Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {FEATURED_COUNTRY_TABS.map((tab) => {
              const active = selectedCountry === tab.code;
              return (
                <button
                  key={tab.code}
                  type="button"
                  onClick={() => {
                    setSelectedCountry(tab.code);
                    setSelectedGenre('All');
                  }}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-500 text-zinc-950 font-semibold'
                      : 'bg-[#13151b] text-zinc-300 border border-[#222633] hover:border-zinc-500 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Genre Filter Row */}
          <div className="flex items-center gap-1 bg-[#13151b] border border-[#202430] p-1 rounded-lg overflow-x-auto no-scrollbar self-start max-w-full">
            {GENRE_FILTERS.map((genre) => {
              const active = selectedGenre === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#222736] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="bg-[#13151b] border border-[#222633] rounded-xl p-8 text-center">
            <p className="text-sm text-zinc-300">{error}</p>
            <button
              type="button"
              onClick={() => setSelectedCountry((c) => c)}
              className="mt-4 px-4 py-2 text-xs font-semibold text-zinc-950 bg-emerald-500 rounded-lg cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {!error && loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="bg-[#13151b] border border-[#222633] rounded-xl p-5 h-36 animate-pulse" />
            ))}
          </div>
        )}

        {!error && !loading && filteredStations.length === 0 && (
          <div className="bg-[#13151b] border border-[#222633] rounded-xl p-10 text-center">
            <p className="font-display text-xl text-white">No matching stations found</p>
            <p className="text-sm text-zinc-400 mt-1">
              Clear your search or genre filter to see all stations in this country.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedGenre('All');
                onGlobalSearch('');
              }}
              className="mt-4 px-4 py-2 text-xs font-semibold text-zinc-950 bg-emerald-500 rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

        {!error && !loading && filteredStations.length > 0 && (
          <div
            className={
              viewMode === 'list'
                ? 'space-y-2.5'
                : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
            }
          >
            {filteredStations.map((station) => (
              <StationCard
                key={station.id}
                station={station}
                navigate={navigate}
                layout={viewMode}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
