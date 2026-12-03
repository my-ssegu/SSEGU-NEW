import React from 'react';
import { Bookmark, ChevronRight, Loader2, Pause, Play } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext.tsx';
import type { RadioStation } from '../types.ts';

interface StationCardProps {
  station: RadioStation;
  navigate: (to: string) => void;
  layout?: 'grid' | 'list';
}

function getStationMonogram(name: string): string {
  const cleaned = name.replace(/^\d+(?:\.\d+)?\s*(FM|AM)?\s*/i, '').trim() || name;
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function StationCard({ station, navigate, layout = 'grid' }: StationCardProps) {
  const { currentStation, status, togglePlay, toggleFavorite, isFavorite } = usePlayer();
  const isCurrent = currentStation?.id === station.id;
  const isPlaying = isCurrent && status === 'playing';
  const isConnecting = isCurrent && status === 'connecting';
  const saved = isFavorite(station.id);

  const stationPath = `/station/${station.countryCode.toLowerCase()}/${station.slug}`;
  const plateLabel = station.frequency
    ? station.frequency.replace(' FM', '')
    : getStationMonogram(station.displayName);

  const handleOpenPage = () => {
    navigate(stationPath);
  };

  if (layout === 'list') {
    return (
      <div
        onClick={handleOpenPage}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenPage();
          }
        }}
        tabIndex={0}
        role="link"
        aria-label={`Open ${station.displayName} page`}
        className={`group flex items-center justify-between gap-3 px-4 py-3 rounded-lg border transition-colors cursor-pointer ${
          isCurrent
            ? 'bg-[#171b24] border-emerald-500/60'
            : 'bg-[#13151b] border-[#222633] hover:bg-[#181b23] hover:border-[#343a4d]'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              togglePlay(station);
            }}
            aria-label={isPlaying ? `Pause ${station.displayName}` : `Play ${station.displayName}`}
            className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center transition-colors cursor-pointer ${
              isPlaying
                ? 'bg-emerald-500 text-zinc-950'
                : 'bg-[#1e222e] text-white hover:bg-emerald-500 hover:text-zinc-950'
            }`}
          >
            {isConnecting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-0.5" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="font-display text-sm sm:text-base font-semibold text-white truncate group-hover:text-emerald-400 transition-colors">
              {station.displayName}
            </div>
            <div className="text-xs text-zinc-400 truncate flex items-center gap-1.5 mt-0.5">
              <span>{station.country}</span>
              {station.city && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{station.city}</span>
                </>
              )}
              {station.frequency && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{station.frequency}</span>
                </>
              )}
              {isPlaying && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400 font-medium">Live</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-3 text-xs text-zinc-400 font-mono tabular-nums shrink-0">
          <span className="font-sans text-zinc-400">{station.tags[0]}</span>
          <span aria-hidden="true">·</span>
          <span>{station.bitrate} kbps</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(station);
            }}
            aria-label={saved ? `Remove ${station.displayName} from saved` : `Save ${station.displayName}`}
            className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              saved ? 'text-emerald-400 bg-emerald-500/10' : 'text-zinc-500 hover:text-white hover:bg-[#222633]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
          </button>
          <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
        </div>
      </div>
    );
  }

  return (
    <article
      onClick={handleOpenPage}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpenPage();
        }
      }}
      tabIndex={0}
      role="link"
      aria-label={`Open ${station.displayName} page`}
      className={`group rounded-xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer ${
        isCurrent
          ? 'bg-[#171b24] border-emerald-500/70'
          : 'bg-[#13151b] border-[#222633] hover:bg-[#171a23] hover:border-[#343a4d]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className={`w-12 h-12 rounded-lg shrink-0 flex flex-col items-center justify-center border font-mono tabular-nums transition-colors ${
              isPlaying
                ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                : 'bg-[#1b1f2a] text-white border-[#2a2f3f] group-hover:border-zinc-500'
            }`}
          >
            <span className="text-xs font-semibold leading-none">{plateLabel}</span>
            {station.frequency && (
              <span className="text-[10px] opacity-75 mt-1 leading-none">FM</span>
            )}
          </div>

          <div className="min-w-0">
            <div className="text-xs text-zinc-400 flex items-center gap-1.5 truncate">
              <span>{station.country}</span>
              {station.city && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{station.city}</span>
                </>
              )}
              {isPlaying && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400 font-medium">Playing</span>
                </>
              )}
            </div>
            <h3 className="font-display text-base sm:text-lg font-semibold text-white leading-snug mt-0.5 line-clamp-2 group-hover:text-emerald-400 transition-colors">
              {station.displayName}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            togglePlay(station);
          }}
          aria-label={isPlaying ? `Pause ${station.displayName}` : `Play ${station.displayName}`}
          className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center transition-colors cursor-pointer ${
            isPlaying
              ? 'bg-emerald-500 text-zinc-950'
              : 'bg-[#1f2432] text-white hover:bg-emerald-500 hover:text-zinc-950'
          }`}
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

      <div className="pt-3 border-t border-[#202430] flex items-center justify-between gap-2">
        <div className="text-xs text-zinc-400 truncate flex items-center gap-1.5 font-mono tabular-nums">
          <span className="font-sans text-zinc-400">{station.tags.slice(0, 2).join(' · ')}</span>
          <span aria-hidden="true">·</span>
          <span>{station.bitrate} kbps</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(station);
          }}
          aria-label={saved ? `Remove ${station.displayName} from saved` : `Save ${station.displayName}`}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
            saved ? 'text-emerald-400 bg-emerald-500/10' : 'text-zinc-500 hover:text-white hover:bg-[#1f2432]'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
        </button>
      </div>
    </article>
  );
}
