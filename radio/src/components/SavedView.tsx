import React from 'react';
import { usePlayer } from '../context/PlayerContext.tsx';
import { StationCard } from './StationCard.tsx';

interface SavedViewProps {
  navigate: (to: string) => void;
}

export function SavedView({ navigate }: SavedViewProps) {
  const { favoriteStations } = usePlayer();

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="border-b border-[#202430] pb-6 mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-emerald-400 tracking-wide">
            Personal Dial
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2">
            Saved Stations
          </h1>
        </div>
        <div className="text-xs font-mono text-zinc-400 tabular-nums">
          {favoriteStations.length} saved
        </div>
      </div>

      {favoriteStations.length === 0 ? (
        <div className="bg-[#13151b] border border-[#222633] rounded-2xl p-12 text-center">
          <h2 className="font-display text-2xl font-semibold text-white">
            Your saved dial is empty
          </h2>
          <p className="text-sm text-zinc-400 mt-2 max-w-md mx-auto">
            Bookmark any radio station from Uganda or across the world to keep quick access here.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/country/UG')}
              className="px-5 py-2.5 text-sm font-semibold text-zinc-950 bg-emerald-500 hover:bg-emerald-400 rounded-lg transition-colors cursor-pointer"
            >
              Browse Uganda Radio
            </button>
            <button
              type="button"
              onClick={() => navigate('/countries')}
              className="px-4 py-2.5 text-sm font-medium text-white bg-[#1a1e29] border border-[#2a2f3d] hover:border-zinc-500 rounded-lg transition-colors cursor-pointer"
            >
              All Countries
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {favoriteStations.map((station) => (
            <StationCard key={station.id} station={station} navigate={navigate} />
          ))}
        </div>
      )}
    </main>
  );
}
