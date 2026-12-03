import React from 'react';
import {
  Bookmark,
  Clock,
  Compass,
  ExternalLink,
  Film,
  Gamepad2,
  Globe,
  Loader2,
  Pause,
  Play,
  Radio,
  Tv,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext.tsx';

interface SidebarProps {
  currentPath: string;
  navigate: (to: string) => void;
}

const PINNED_COUNTRIES = [
  { code: 'UG', name: 'Uganda' },
  { code: 'KE', name: 'Kenya' },
  { code: 'TZ', name: 'Tanzania' },
  { code: 'RW', name: 'Rwanda' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'JM', name: 'Jamaica' },
];

const EXTERNAL_MENU_ITEMS = [
  { label: 'Live TV', href: 'https://ssegu.com/tv/', icon: Tv },
  { label: 'Firimu', href: 'https://ssegu.com/firimu/', icon: Film },
  { label: 'Games', href: 'https://ssegu.com/games/', icon: Gamepad2 },
];

export function Sidebar({ currentPath, navigate }: SidebarProps) {
  const { currentStation, status, togglePlay, favoriteStations, recentStations } = usePlayer();

  const navItems = [
    { label: 'Discover', path: '/', icon: Compass },
    { label: 'Countries', path: '/countries', icon: Globe },
    { label: 'Saved', path: '/saved', icon: Bookmark, count: favoriteStations.length },
    { label: 'Recent', path: '/recent', icon: Clock, count: recentStations.length },
  ];

  const isPlaying = status === 'playing';
  const isConnecting = status === 'connecting';

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-[#0f1116] border-r border-[#202430] h-screen sticky top-0 select-none">
      <div className="h-16 px-5 flex items-center border-b border-[#202430]">
        <a
          href="/radio/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap"
        >
          Ssegu
        </a>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-7">
        <nav aria-label="App Navigation" className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.path === '/'
                ? currentPath === '/'
                : currentPath.toLowerCase().startsWith(item.path.toLowerCase());
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`w-full h-10 px-3 rounded-lg flex items-center justify-between text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1a1e29] text-white'
                    : 'text-zinc-400 hover:text-white hover:bg-[#151821]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-400' : 'text-zinc-500'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono text-xs text-zinc-500 tabular-nums">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div>
          <div className="px-3 mb-2">
            <span className="text-xs font-medium text-zinc-500">More on Ssegu</span>
          </div>
          <nav aria-label="Ssegu Services" className="space-y-1">
            {EXTERNAL_MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group w-full h-10 px-3 rounded-lg flex items-center justify-between text-sm font-medium text-zinc-400 hover:text-white hover:bg-[#151821] transition-colors"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 text-zinc-500 group-hover:text-emerald-400 transition-colors" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-300 shrink-0 transition-colors" />
                </a>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500">Country Hubs</span>
            <button
              type="button"
              onClick={() => navigate('/countries')}
              className="text-xs text-emerald-400 hover:underline cursor-pointer"
            >
              All
            </button>
          </div>
          <div className="space-y-0.5">
            {PINNED_COUNTRIES.map((c) => {
              const target = `/country/${c.code}`;
              const active = currentPath.toUpperCase() === target;
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => navigate(target)}
                  className={`w-full h-9 px-3 rounded-md flex items-center justify-between text-sm transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-300 font-medium'
                      : 'text-zinc-400 hover:text-white hover:bg-[#151821]'
                  }`}
                >
                  <span className="truncate">{c.name}</span>
                  <span className="font-mono text-[11px] text-zinc-500">{c.code}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Deck Anchor inside Sidebar */}
      <div className="p-3 border-t border-[#202430] bg-[#0c0e12]">
        {currentStation ? (
          <div className="rounded-lg bg-[#151821] border border-[#242834] p-3">
            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() =>
                  navigate(`/station/${currentStation.countryCode.toLowerCase()}/${currentStation.slug}`)
                }
                className="text-left min-w-0 flex-1 group cursor-pointer"
              >
                <div className="text-[11px] font-mono text-emerald-400 truncate">
                  {isPlaying ? 'Live Now' : isConnecting ? 'Connecting' : 'Paused'}
                </div>
                <div className="text-sm font-semibold text-white truncate group-hover:underline mt-0.5">
                  {currentStation.displayName}
                </div>
                <div className="text-xs text-zinc-400 truncate">{currentStation.country}</div>
              </button>

              <button
                type="button"
                onClick={() => togglePlay()}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-10 h-10 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                {isConnecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => navigate('/country/UG')}
            className="w-full rounded-lg bg-[#151821] border border-[#242834] hover:border-zinc-700 p-3 flex items-center gap-3 text-left transition-colors cursor-pointer"
          >
            <div className="w-9 h-9 rounded-md bg-zinc-800 flex items-center justify-center text-zinc-400 shrink-0">
              <Radio className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">Ready to Tune</div>
              <div className="text-[11px] text-zinc-400 truncate">Pick any country station</div>
            </div>
          </button>
        )}
      </div>
    </aside>
  );
}
