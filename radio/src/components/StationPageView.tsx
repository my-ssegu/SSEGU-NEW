import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ExternalLink,
  Link2,
  Loader2,
  Moon,
  Pause,
  Play,
  Radio,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { usePlayer } from '../context/PlayerContext.tsx';
import { StationCard } from './StationCard.tsx';
import type { RadioStation } from '../types.ts';

interface StationPageViewProps {
  stationKey: string;
  countryHint?: string;
  navigate: (to: string) => void;
}

const EQ_DELAYS = ['0ms', '140ms', '280ms', '90ms', '210ms', '60ms', '190ms', '120ms'];
const SLEEP_OPTIONS = [15, 30, 45, 60];

function formatCountdown(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StationPageView({ stationKey, countryHint, navigate }: StationPageViewProps) {
  const {
    currentStation,
    status,
    errorMessage,
    volume,
    muted,
    sleepMinutes,
    sleepRemainingSec,
    playStation,
    togglePlay,
    setVolume,
    toggleMute,
    toggleFavorite,
    isFavorite,
    setSleepTimer,
  } = usePlayer();

  const [station, setStation] = useState<RadioStation | null>(null);
  const [related, setRelated] = useState<RadioStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'auto' });

    const query = countryHint ? `?country=${encodeURIComponent(countryHint.toUpperCase())}` : '';
    fetch(`/radio/api/stations/${encodeURIComponent(stationKey)}${query}`)
      .then((res) => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      })
      .then((data) => {
        if (!cancelled) {
          setStation(data.station || null);
          setRelated(Array.isArray(data.related) ? data.related : []);
          if (data.station) {
            document.title = `${data.station.displayName} — ${data.station.country} | Ssegu`;
          }
        }
      })
      .catch(() => {
        if (!cancelled) setError('This station could not be loaded.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [stationKey, countryHint]);

  if (loading) {
    return (
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="h-72 bg-[#13151b] border border-[#222633] rounded-2xl animate-pulse" />
      </main>
    );
  }

  if (error || !station) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="bg-[#13151b] border border-[#222633] rounded-2xl p-10">
          <h1 className="font-display text-3xl font-bold text-white">Station Unavailable</h1>
          <p className="text-sm text-zinc-400 mt-2">
            {error || 'We could not locate this radio broadcast.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-zinc-950 bg-emerald-500 rounded-lg cursor-pointer"
          >
            Return to Discover
          </button>
        </div>
      </main>
    );
  }

  const isCurrent = currentStation?.id === station.id;
  const isPlaying = isCurrent && status === 'playing';
  const isConnecting = isCurrent && status === 'connecting';
  const isError = isCurrent && status === 'error';
  const saved = isFavorite(station.id);

  const handleCopyLink = () => {
    const shareUrl = window.location.href;
    navigator.clipboard
      ?.writeText(shareUrl)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  const stateLabel = isPlaying
    ? 'Live Broadcast'
    : isConnecting
    ? 'Connecting to Stream...'
    : isError
    ? errorMessage || 'Stream Unavailable'
    : isCurrent && status === 'paused'
    ? 'Broadcast Paused'
    : 'Ready to Stream';

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-zinc-400 mb-6 overflow-x-auto whitespace-nowrap">
        <button
          type="button"
          onClick={() => navigate('/countries')}
          className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Countries</span>
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate(`/country/${station.countryCode}`)}
          className="hover:text-white transition-colors cursor-pointer"
        >
          {station.country}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-zinc-200 font-medium truncate">{station.displayName}</span>
      </nav>

      {/* Studio Broadcast Deck */}
      <section className="bg-[#13151b] border border-[#242834] rounded-2xl p-6 sm:p-8 lg:p-10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="flex flex-col sm:flex-row items-start gap-6 min-w-0">
            <div
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-xl border shrink-0 flex flex-col items-center justify-center font-mono tabular-nums transition-colors ${
                isPlaying
                  ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
                  : 'bg-[#1a1e29] text-white border-[#2c3142]'
              }`}
            >
              {station.frequency ? (
                <>
                  <span className="text-lg sm:text-xl font-bold leading-none">
                    {station.frequency.replace(' FM', '')}
                  </span>
                  <span className="text-[11px] opacity-75 mt-1 leading-none">FM</span>
                </>
              ) : (
                <Radio className="w-8 h-8" />
              )}
            </div>

            <div className="min-w-0">
              <div className="text-xs font-mono text-zinc-400 flex flex-wrap items-center gap-2">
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
                    <span className="tabular-nums">{station.frequency}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className={isPlaying ? 'text-emerald-400 font-semibold' : isError ? 'text-red-400' : 'text-zinc-300'}>
                  {stateLabel}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white mt-2 leading-tight">
                {station.displayName}
              </h1>

              <p className="text-sm text-zinc-400 mt-3 flex flex-wrap items-center gap-2">
                <span>{station.tags.join(' · ')}</span>
                <span aria-hidden="true">·</span>
                <span>{station.language}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{station.codec} {station.bitrate} kbps</span>
              </p>
            </div>
          </div>

          {/* Live Equalizer Bars */}
          <div className="flex items-end gap-1.5 h-12 px-4 py-2 bg-[#0d0f14] border border-[#222633] rounded-lg self-start lg:self-center shrink-0" aria-hidden="true">
            {EQ_DELAYS.map((delay, i) => (
              <span
                key={i}
                style={{ animationDelay: delay }}
                className={`w-1.5 rounded-xs transition-all ${
                  isPlaying
                    ? 'h-8 bg-emerald-400 eq-bar-active'
                    : 'h-2.5 bg-zinc-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Transport & Utility Bar */}
        <div className="mt-8 pt-6 border-t border-[#222633] flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => (isCurrent ? togglePlay() : playStation(station))}
              className="inline-flex items-center justify-center gap-2.5 px-6 min-h-[48px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Connecting</span>
                </>
              ) : isPlaying ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>Pause Broadcast</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>{isError ? 'Retry Stream' : 'Play Live'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleFavorite(station)}
              className={`inline-flex items-center gap-2 px-4 min-h-[48px] rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                saved
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : 'border-[#2a2f3d] text-zinc-300 hover:border-zinc-500 hover:text-white'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
              <span>{saved ? 'Saved' : 'Save Station'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-2 px-4 min-h-[48px] rounded-lg border border-[#2a2f3d] text-zinc-300 hover:border-zinc-500 hover:text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Link2 className="w-4 h-4" />}
              <span>{copied ? 'Link Copied' : 'Share Page'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            {/* Sleep Timer Controls */}
            <div className="flex items-center gap-2 bg-[#0d0f14] border border-[#222633] rounded-lg px-2.5 py-1.5">
              <Moon className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span className="text-xs text-zinc-400 whitespace-nowrap">
                {sleepRemainingSec !== null ? formatCountdown(sleepRemainingSec) : 'Sleep'}
              </span>
              <div className="flex items-center gap-1">
                {SLEEP_OPTIONS.map((mins) => {
                  const active = sleepMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setSleepTimer(active ? null : mins)}
                      className={`px-2 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-zinc-950 font-semibold'
                          : 'text-zinc-400 hover:text-white hover:bg-[#1b1f2a]'
                      }`}
                    >
                      {mins}m
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Volume Control */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute volume' : 'Mute volume'}
                className="w-10 h-10 rounded-lg border border-[#2a2f3d] hover:border-zinc-500 flex items-center justify-center text-zinc-300 cursor-pointer"
              >
                {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                aria-label="Broadcast volume"
                className="w-24 sm:w-28 accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Metadata & Country Siblings */}
      <section className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-[#13151b] border border-[#222633] rounded-xl p-6">
          <h2 className="font-display text-lg font-semibold text-white pb-4 border-b border-[#202430]">
            Broadcast Profile
          </h2>
          <dl className="divide-y divide-[#202430] text-sm">
            <div className="py-3.5 flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Country</dt>
              <dd className="font-medium text-white">
                <button
                  type="button"
                  onClick={() => navigate(`/country/${station.countryCode}`)}
                  className="text-emerald-400 hover:underline cursor-pointer"
                >
                  {station.country}
                </button>
              </dd>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Region</dt>
              <dd className="font-medium text-white">{station.region}</dd>
            </div>
            {station.city && (
              <div className="py-3.5 flex items-center justify-between gap-4">
                <dt className="text-zinc-400">Broadcast City</dt>
                <dd className="font-medium text-white">{station.city}</dd>
              </div>
            )}
            <div className="py-3.5 flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Frequency</dt>
              <dd className="font-mono tabular-nums text-white">
                {station.frequency || 'Digital Stream'}
              </dd>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Languages</dt>
              <dd className="font-medium text-white text-right">{station.language}</dd>
            </div>
            <div className="py-3.5 flex items-center justify-between gap-4">
              <dt className="text-zinc-400">Audio Format</dt>
              <dd className="font-mono tabular-nums text-white">
                {station.codec} · {station.bitrate} kbps
              </dd>
            </div>
            {station.homepage &&
              (station.homepage.startsWith('http://') || station.homepage.startsWith('https://')) && (
                <div className="py-3.5 flex items-center justify-between gap-4">
                  <dt className="text-zinc-400">Broadcaster Site</dt>
                  <dd>
                    <a
                      href={station.homepage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-medium"
                    >
                      <span>Visit Station</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </dd>
                </div>
              )}
          </dl>
        </div>

        <div className="lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <h2 className="font-display text-xl font-bold text-white">
              More in {station.country}
            </h2>
            <button
              type="button"
              onClick={() => navigate(`/country/${station.countryCode}`)}
              className="text-xs font-medium text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all {station.country} stations →
            </button>
          </div>

          {related.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.slice(0, 6).map((item) => (
                <StationCard key={item.id} station={item} navigate={navigate} />
              ))}
            </div>
          ) : (
            <div className="bg-[#13151b] border border-[#222633] rounded-xl p-8 text-center">
              <p className="text-sm text-zinc-400">
                Explore other countries in the Ssegu directory.
              </p>
              <button
                type="button"
                onClick={() => navigate('/countries')}
                className="mt-4 px-4 py-2 text-xs font-semibold text-zinc-950 bg-emerald-500 rounded-lg cursor-pointer"
              >
                Browse Countries
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
