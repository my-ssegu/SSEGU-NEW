import {
  Baby,
  Clapperboard,
  Compass,
  Film,
  Flame,
  Globe,
  Music,
  Newspaper,
  Sparkles,
  Trophy,
  Tv,
  Utensils,
} from 'lucide-react';
import { getChannelMonogram, getMarkPalette } from '../utils/channelVisuals';

interface ChannelMarkProps {
  slug: string;
  name: string;
  glyph?: string;
  accentColor?: string;
  size?: 'sm' | 'md' | 'lg';
}

function GlyphIcon({ glyph, className }: { glyph?: string; className: string }) {
  switch ((glyph || '').toLowerCase()) {
    case 'news':
      return <Newspaper className={className} />;
    case 'sports':
      return <Trophy className={className} />;
    case 'film':
    case 'movies':
      return <Film className={className} />;
    case 'series':
    case 'entertainment':
      return <Clapperboard className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'kids':
    case 'animation':
      return <Baby className={className} />;
    case 'docs':
    case 'documentary':
    case 'science':
      return <Compass className={className} />;
    case 'cooking':
    case 'life':
      return <Utensils className={className} />;
    case 'culture':
      return <Sparkles className={className} />;
    case 'trending':
      return <Flame className={className} />;
    case 'public':
      return <Globe className={className} />;
    default:
      return <Tv className={className} />;
  }
}

export function ChannelMark({ slug, name, glyph, accentColor, size = 'md' }: ChannelMarkProps) {
  const fallbackPalette = getMarkPalette(slug);
  const palette = accentColor
    ? {
        bg: `${accentColor}24`,
        border: `${accentColor}4D`,
        ink: accentColor,
      }
    : fallbackPalette;
  const monogram = getChannelMonogram(name);

  const dims =
    size === 'sm'
      ? 'w-10 h-10 rounded-lg'
      : size === 'lg'
        ? 'w-16 h-16 rounded-xl'
        : 'w-12 h-12 rounded-xl';

  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  const textSize = size === 'sm' ? 'text-[10px]' : size === 'lg' ? 'text-xs' : 'text-[11px]';

  return (
    <div
      className={`${dims} relative shrink-0 flex flex-col items-center justify-center border select-none overflow-hidden`}
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
        color: palette.ink,
      }}
      aria-hidden="true"
    >
      <GlyphIcon glyph={glyph} className={`${iconSize} opacity-90`} />
      <span className={`${textSize} font-mono font-semibold tracking-tight leading-none mt-0.5 opacity-85`}>
        {monogram}
      </span>
    </div>
  );
}
