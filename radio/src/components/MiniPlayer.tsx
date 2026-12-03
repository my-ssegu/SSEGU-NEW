import React from 'react';
import { ArrowUpRight, Bookmark, Compass, Globe, Loader2, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext.tsx';

interface MiniPlayerProps {
  currentPath: string;
  navigate: (to: string) => void;
}

export function MiniPlayer({ currentPath, navigate }: MiniPlayerProps) {
  const { currentStation, status, muted, togglePlay, toggleMute, stop } = usePlayer();

  const stationPath = currentStation
    ? `/station/${currentStation.countryCode.toLowerCase()}/${currentStation.slug}`
    : '';
  const onStationPage =
    Boolean(currentStation) &&
    (currentPath.toLowerCase() === stationPath.toLowerCase() ||
      currentPath.includes(currentStation!.id));

  const statusText =
    status === 'playing'
      ? 'Live'
      : status === 'connecting'
      ? 'Connecting'
      : status === 'error'
      ? 'Offline'
      : 'Paused';

  const mobileTabs = [
    { label: 'Discover', path: '/', icon: Compass },
    { label: 'Countries', path: '/countries', icon: Globe },
    { label: 'Saved', path: '/saved', icon: Bookmark },
  ];

  return (
    <>
      {/* Desktop Mini-Player Bar (only when playing & not on dedicated station page) */}
      {currentStation && !onStationPage && (
        <div className="hidden lg:block fixed bottom-0 right-0 left-64 z-40 bg-[#13151b]/95 backdrop-blur-md border-t border-[#242834]">
          <div className="px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <button
                type="button"
                onClick={() => togglePlay()}
                aria-label={status === 'playing' ? 'Pause broadcast' : 'Play broadcast'}
                className="w-10 h-10 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                {status === 'connecting' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : status === 'playing' ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => navigate(stationPath)}
                className="text-left min-w-0 group cursor-pointer"
              >
                <div className="font-display text-sm font-semibold text-white truncate group-hover:underline">
                  {currentStation.displayName}
                </div>
                <div className="text-xs text-zinc-400 truncate flex items-center gap-1.5">
                  <span>{currentStation.country}</span>
                  <span aria-hidden="true">·</span>
                  <span className={status === 'playing' ? 'text-emerald-400 font-medium' : ''}>
                    {statusText}
                  </span>
                </div>
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute' : 'Mute'}
                className="w-10 h-10 rounded-lg text-zinc-400 hover:text-white hover:bg-[#1b1e28] flex items-center justify-center transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => navigate(stationPath)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-200 border border-[#2a2f3d] hover:border-zinc-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Station Page</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={stop}
                aria-label="Close player"
                className="w-10 h-10 rounded-lg text-zinc-400 hover:text-white hover:bg-[#1b1e28] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Super-App Tab Dock (single 56px sticky bar keeping total mobile chrome under 15%) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#0f1116]/95 backdrop-blur-md border-t border-[#202430] px-2 flex items-center justify-around"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const active =
            tab.path === '/'
              ? currentPath === '/'
              : currentPath.toLowerCase().startsWith(tab.path.toLowerCase());
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`min-w-[60px] h-11 flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors cursor-pointer ${
                active ? 'text-emerald-400' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}

        {currentStation && !onStationPage && (
          <button
            type="button"
            onClick={() => togglePlay()}
            aria-label={status === 'playing' ? 'Pause active station' : 'Play active station'}
            className="min-w-[76px] max-w-[130px] h-10 px-2.5 rounded-lg bg-emerald-500 text-zinc-950 flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            {status === 'connecting' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : status === 'playing' ? (
              <Pause className="w-3.5 h-3.5 fill-current shrink-0" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            )}
            <span className="text-[11px] font-semibold truncate">{currentStation.displayName}</span>
          </button>
        )}
      </nav>
    </>
  );
}
