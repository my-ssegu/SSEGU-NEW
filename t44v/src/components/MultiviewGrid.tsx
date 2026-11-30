import Hls from 'hls.js';
import { Expand, Loader2, Plus, Radio, RefreshCw, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChannelDetailResponse, ChannelItem, StreamSource } from '../types';

const API_BASE = import.meta.env.DEV ? '/api' : '/api/tv';

interface MultiviewGridProps {
  slots: (ChannelItem | null)[];
  availableChannels: ChannelItem[];
  onAssignSlot: (slotIndex: number, channel: ChannelItem | null) => void;
  onExpandChannel: (channel: ChannelItem) => void;
}

function MultiviewTile({
  slotIndex,
  channel,
  isAudioActive,
  availableChannels,
  onToggleAudio,
  onAssign,
  onExpand,
}: {
  slotIndex: number;
  channel: ChannelItem | null;
  isAudioActive: boolean;
  availableChannels: ChannelItem[];
  onToggleAudio: () => void;
  onAssign: (ch: ChannelItem | null) => void;
  onExpand: (ch: ChannelItem) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [streams, setStreams] = useState<StreamSource[]>([]);
  const [streamIdx, setStreamIdx] = useState(0);
  const [useRelay, setUseRelay] = useState(false);
  const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    if (!channel) {
      setStreams([]);
      setState('idle');
      return;
    }
    let cancelled = false;
    setState('loading');
    setStreamIdx(0);
    setUseRelay(false);

    fetch(`${API_BASE}/channels/${encodeURIComponent(channel.slug)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Failed'))))
      .then((data: ChannelDetailResponse) => {
        if (!cancelled) {
          setStreams(data.streams || []);
          if (!data.streams || data.streams.length === 0) {
            setState('error');
          }
        }
      })
      .catch(() => {
        if (!cancelled) setState('error');
      });

    return () => {
      cancelled = true;
    };
  }, [channel?.slug]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !channel || streams.length === 0) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const current = streams[streamIdx];
    if (!current) {
      setState('error');
      return;
    }

    const url = useRelay
      ? `${API_BASE}/stream-proxy?slug=${encodeURIComponent(channel.slug)}&url=${encodeURIComponent(current.url)}`
      : current.url;

    const advance = () => {
      if (!useRelay && !current.url.includes('pxfy.dev')) {
        setUseRelay(true);
      } else if (streamIdx + 1 < streams.length) {
        setUseRelay(false);
        setStreamIdx((i) => i + 1);
      } else {
        setState('error');
      }
    };

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        manifestLoadingTimeOut: 8000,
      });
      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          hls.destroy();
          hlsRef.current = null;
          advance();
        }
      });
      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      video.play().catch(() => {});
    }
  }, [channel, streams, streamIdx, useRelay]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = !isAudioActive;
    }
  }, [isAudioActive]);

  const filteredList = availableChannels
    .filter((c) => c.name.toLowerCase().includes(filterText.toLowerCase()))
    .slice(0, 24);

  return (
    <div className="relative aspect-video bg-[#0C1018] border border-white/[0.08] rounded-xl overflow-hidden flex flex-col">
      {channel ? (
        <>
          <video
            ref={videoRef}
            playsInline
            muted={!isAudioActive}
            onPlaying={() => setState('playing')}
            className="w-full h-full object-contain bg-black"
          />

          {state === 'loading' && (
            <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2 text-xs text-slate-300">
              <Loader2 className="w-6 h-6 text-[#38BDF8] animate-spin" />
              <span>Tuning {channel.name}...</span>
            </div>
          )}

          {state === 'error' && (
            <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center gap-2 p-4 text-center">
              <Radio className="w-6 h-6 text-slate-400" />
              <p className="text-xs text-slate-300">{channel.name} feed unavailable</p>
              <button
                type="button"
                onClick={() => {
                  setStreamIdx(0);
                  setUseRelay(false);
                  setState('loading');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1A2232] text-xs text-white hover:bg-[#243047]"
              >
                <RefreshCw className="w-3 h-3" />
                Retry
              </button>
            </div>
          )}

          {/* Overlay Controls */}
          <div className="absolute inset-x-0 top-0 p-2.5 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                0{slotIndex + 1}
              </span>
              <span className="text-xs font-semibold text-white truncate">{channel.name}</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={onToggleAudio}
                title={isAudioActive ? 'Mute screen' : 'Listen to this screen'}
                aria-label={isAudioActive ? 'Mute screen' : 'Listen to this screen'}
                className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors ${
                  isAudioActive
                    ? 'bg-[#0EA5E9] text-white'
                    : 'bg-black/60 text-slate-300 hover:bg-black/80'
                }`}
              >
                {isAudioActive ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onExpand(channel)}
                title="Open in full player"
                aria-label="Open in full player"
                className="w-7 h-7 flex items-center justify-center rounded-md bg-black/60 text-slate-300 hover:bg-black/80 hover:text-white"
              >
                <Expand className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onAssign(null)}
                title="Clear screen"
                aria-label="Clear screen"
                className="w-7 h-7 flex items-center justify-center rounded-md bg-black/60 text-slate-300 hover:bg-black/80 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-4 text-center">
          {!pickerOpen ? (
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="flex flex-col items-center gap-2 text-slate-400 hover:text-[#38BDF8] transition-colors"
            >
              <div className="w-11 h-11 rounded-xl border border-dashed border-white/20 flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium">Add Channel to Screen {slotIndex + 1}</span>
            </button>
          ) : (
            <div className="w-full h-full flex flex-col bg-[#111622] p-3 text-left">
              <div className="flex items-center gap-2 mb-2">
                <input
                  type="text"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter loaded channels..."
                  className="flex-1 bg-[#0B0E14] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                />
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto ssegu-scroll space-y-1">
                {filteredList.map((ch) => (
                  <button
                    key={ch.slug}
                    type="button"
                    onClick={() => {
                      onAssign(ch);
                      setPickerOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-md text-xs text-slate-200 hover:bg-[#0EA5E9]/20 hover:text-[#38BDF8] truncate"
                  >
                    {ch.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function MultiviewGrid({
  slots,
  availableChannels,
  onAssignSlot,
  onExpandChannel,
}: MultiviewGridProps) {
  const [audioSlot, setAudioSlot] = useState(0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Multiview Studio</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Watch up to four live broadcasts simultaneously. Click the speaker icon on any tile to solo its audio.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            availableChannels.slice(0, 4).forEach((ch, idx) => onAssignSlot(idx, ch));
          }}
          className="px-3.5 py-2 rounded-lg bg-[#161C28] hover:bg-[#1E2636] border border-white/10 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
        >
          Auto-Fill 4 Live Channels
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {slots.map((ch, idx) => (
          <MultiviewTile
            key={idx}
            slotIndex={idx}
            channel={ch}
            isAudioActive={audioSlot === idx}
            availableChannels={availableChannels}
            onToggleAudio={() => setAudioSlot((prev) => (prev === idx ? -1 : idx))}
            onAssign={(nextCh) => onAssignSlot(idx, nextCh)}
            onExpand={onExpandChannel}
          />
        ))}
      </div>
    </div>
  );
}
