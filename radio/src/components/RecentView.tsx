import React from 'react';
import { usePlayer } from '../context/PlayerContext.tsx';
import { StationCard } from './StationCard.tsx';

interface RecentViewProps {
  navigate: (to: string) => void;
}

export function RecentView({ navigate }: RecentViewProps) {
  const { recentStations, clearRecent } = usePlayer();

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="border-b border-[#202430] pb-6 mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-emerald-400 tracking-wide">
            Listening History
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2">
            Recently Played
          </h1>
        </div>
        {recentStations.length > 0 && (
          <button
            type="button"
            onClick={clearRecent}
            className="text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            Clear History
          </button>
        )}
      </div>

      {recentStations.length === 0 ? (
        <div className="bg-[#13151b] border border-[#222633] rounded-2xl p-12 text-center">
          <h2 className="font-display text-2xl font-semibold text-white">
            No stations played yet
          </h2>
          <p className="text-sm text-zinc-400 mt-2 max-w-md mx-auto">
            Tune into any station and your listening history will appear here for one-tap replay.
          </p>
          <button
            type="button"
            onClick={() => navigate('/country/UG')}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-zinc-950 bg-emerald-500 hover:bg-emerald-400 rounded-lg transition-colors cursor-pointer"
          >
            Explore Uganda FM
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {recentStations.map((station) => (
            <StationCard key={station.id} station={station} navigate={navigate} />
          ))}
        </div>
      )}
    </main>
  );
}
