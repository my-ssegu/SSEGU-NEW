import { Heart, Play } from 'lucide-react';
import type { ChannelItem } from '../types';
import { countryCodeToFlag, countryCodeToName } from '../utils/channelVisuals';
import { ChannelMark } from './ChannelMark';

interface ChannelCardProps {
  channel: ChannelItem;
  isActive?: boolean;
  isFavorite?: boolean;
  onSelect: (channel: ChannelItem) => void;
  onToggleFavorite: (channel: ChannelItem) => void;
}

export function ChannelCard({
  channel,
  isActive = false,
  isFavorite = false,
  onSelect,
  onToggleFavorite,
}: ChannelCardProps) {
  const flag = countryCodeToFlag(channel.countryCode);
  const countryLabel =
    channel.countryName || (channel.countryCode ? countryCodeToName(channel.countryCode) : '');
  const categoryLabel = channel.category || (channel.glyph && channel.glyph !== 'tv' ? channel.glyph : '');

  return (
    <div
      className={`group relative flex items-center gap-3.5 p-3.5 rounded-xl border transition-all duration-150 ${
        isActive
          ? 'bg-[#161E2E] border-[#0EA5E9]/60 shadow-[0_0_0_1px_rgba(14,165,233,0.2)]'
          : 'bg-[#12161F] border-white/[0.07] hover:bg-[#171D2A] hover:border-white/[0.14]'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(channel)}
        className="flex items-center gap-3.5 min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded-lg"
      >
        <ChannelMark
          slug={channel.slug}
          name={channel.name}
          glyph={channel.glyph}
          accentColor={channel.accentColor}
          size="md"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm font-semibold text-slate-100 group-hover:text-[#38BDF8] transition-colors truncate">
              {channel.name}
            </h3>
          </div>

          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400 truncate">
            {flag && <span aria-hidden="true">{flag}</span>}
            {countryLabel && <span className="truncate">{countryLabel}</span>}
            {countryLabel && categoryLabel && <span aria-hidden="true">·</span>}
            {categoryLabel && (
              <span className="capitalize truncate text-slate-400">{categoryLabel}</span>
            )}
            {!countryLabel && !categoryLabel && (
              <span className="text-slate-500">Live Broadcast</span>
            )}
          </div>

          {channel.programTitle && (
            <p className="mt-1 text-[11px] text-slate-500 truncate">
              On now: {channel.programTitle}
            </p>
          )}
        </div>
      </button>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onSelect(channel)}
          aria-label={`Watch ${channel.name}`}
          title={`Watch ${channel.name}`}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-[#0EA5E9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(channel);
          }}
          aria-label={isFavorite ? `Remove ${channel.name} from favorites` : `Add ${channel.name} to favorites`}
          title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
          className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
            isFavorite
              ? 'text-rose-400 bg-rose-500/10 hover:bg-rose-500/20'
              : 'text-slate-500 hover:text-slate-200 hover:bg-white/[0.06]'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>
    </div>
  );
}
