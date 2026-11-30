import Hls from 'hls.js';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  Maximize,
  Maximize2,
  Minimize,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Radio,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ChannelDetailResponse, ChannelItem } from '../types';

const API_BASE = import.meta.env.DEV ? '/api' : '/api/tv';
import { countryCodeToFlag, countryCodeToName } from '../utils/channelVisuals';
import { ChannelMark } from './ChannelMark';

export interface LivePlayerHandle {
  enterPictureInPicture: () => Promise<boolean>;
  exitPictureInPicture: () => Promise<void>;
  isPlaying: () => boolean;
}

interface LivePlayerProps {
  detail: ChannelDetailResponse | null;
  loading: boolean;
  error: string | null;
  isFavorite: boolean;
  theaterMode: boolean;
  isMinimized: boolean;
  autoPip: boolean;
  onToggleAutoPip: () => void;
  onMinimize: () => void;
  onRestore: () => void;
  onToggleTheater: () => void;
  onToggleFavorite: (channel: ChannelItem) => void;
  onSelectChannel: (channel: ChannelItem) => void;
  onClose: () => void;
  onPrevChannel?: () => void;
  onNextChannel?: () => void;
  onSelectCountry?: (countrySlug: string, countryName: string) => void;
}

type PlayerStatus = 'loading' | 'playing' | 'paused' | 'error' | 'nostream';

interface WebkitVideoElement extends HTMLVideoElement {
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
  webkitPresentationMode?: string;
}

export const LivePlayer = forwardRef<LivePlayerHandle, LivePlayerProps>(function LivePlayer(
  {
    detail,
    loading,
    error,
    isFavorite,
    theaterMode,
    isMinimized,
    autoPip,
    onToggleAutoPip,
    onMinimize,
    onRestore,
    onToggleTheater,
    onToggleFavorite,
    onSelectChannel,
    onClose,
    onPrevChannel,
    onNextChannel,
    onSelectCountry,
  },
  ref
) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [streamIndex, setStreamIndex] = useState(0);
  const [useRelay, setUseRelay] = useState(false);
  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [statusMessage, setStatusMessage] = useState('Connecting to live broadcast...');
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isInPiP, setIsInPiP] = useState(false);
  const [levels, setLevels] = useState<{ index: number; label: string }[]>([]);
  const [currentLevel, setCurrentLevel] = useState<number>(-1);
  const [showSettings, setShowSettings] = useState(false);

  const streams = useMemo(() => detail?.streams ?? [], [detail]);
  const channel = detail?.channel ?? null;

  const isMinimizedRef = useRef(isMinimized);
  isMinimizedRef.current = isMinimized;

  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;

  const enterPiPInternal = useCallback(async (): Promise<boolean> => {
    const video = videoRef.current as WebkitVideoElement | null;
    if (!video) return false;
    if (video.readyState < 1) return false;

    try {
      if (document.pictureInPictureElement === video) {
        setIsInPiP(true);
        return true;
      }
      if (document.pictureInPictureEnabled && typeof video.requestPictureInPicture === 'function') {
        await video.requestPictureInPicture();
        setIsInPiP(true);
        return true;
      }
      if (
        typeof video.webkitSupportsPresentationMode === 'function' &&
        video.webkitSupportsPresentationMode('picture-in-picture') &&
        typeof video.webkitSetPresentationMode === 'function'
      ) {
        video.webkitSetPresentationMode('picture-in-picture');
        setIsInPiP(true);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }, []);

  const exitPiPInternal = useCallback(async (): Promise<void> => {
    const video = videoRef.current as WebkitVideoElement | null;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (
        video &&
        video.webkitPresentationMode === 'picture-in-picture' &&
        typeof video.webkitSetPresentationMode === 'function'
      ) {
        video.webkitSetPresentationMode('inline');
      }
    } catch {
      // Ignore PiP exit errors
    } finally {
      setIsInPiP(false);
    }
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      enterPictureInPicture: enterPiPInternal,
      exitPictureInPicture: exitPiPInternal,
      isPlaying: () => {
        const video = videoRef.current;
        return Boolean(video && !video.paused && !video.ended && video.readyState >= 2);
      },
    }),
    [enterPiPInternal, exitPiPInternal]
  );

  // Reset server & relay index when channel changes
  useEffect(() => {
    setStreamIndex(0);
    setUseRelay(false);
    setLevels([]);
    setCurrentLevel(-1);
    setShowSettings(false);
    if (loading) {
      setStatus('loading');
      setStatusMessage('Tuning live signal...');
    }
  }, [channel?.slug, loading]);

  const activeStream = streams[streamIndex] ?? null;

  const advanceFallback = useCallback(() => {
    if (!useRelay && activeStream && !activeStream.url.includes('pxfy.dev')) {
      setUseRelay(true);
      setStatusMessage('Trying relay connection...');
      return;
    }
    if (streamIndex + 1 < streams.length) {
      setUseRelay(false);
      setStreamIndex((prev) => prev + 1);
      setStatusMessage(`Switching to Server ${streamIndex + 2}...`);
    } else {
      setStatus('error');
      setStatusMessage('This broadcast feed is currently offline or region-restricted.');
    }
  }, [activeStream, streamIndex, streams.length, useRelay]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (loading) {
      setStatus('loading');
      setStatusMessage('Tuning live signal...');
      return;
    }

    if (!activeStream) {
      setStatus('nostream');
      setStatusMessage('No active stream source is available for this channel right now.');
      return;
    }

    setStatus('loading');
    setStatusMessage(
      useRelay
        ? `Connecting via Relay (Server ${streamIndex + 1})...`
        : `Connecting to Server ${streamIndex + 1}...`
    );

    const playbackUrl = useRelay
      ? `${API_BASE}/stream-proxy?slug=${encodeURIComponent(channel?.slug || '')}&url=${encodeURIComponent(activeStream.url)}`
      : activeStream.url;

    let settled = false;
    let manifestTimer: ReturnType<typeof setTimeout> | undefined;
    const failAttempt = () => {
      if (settled) return;
      settled = true;
      if (manifestTimer) clearTimeout(manifestTimer);
      advanceFallback();
    };
    const tryPlay = () => {
      video.play().catch(() => {
        // Autoplay policy is not evidence of a dead feed. Keep the valid
        // stream selected and let the viewer start it with the Play control.
        setStatus('paused');
        setStatusMessage('Broadcast connected. Press Play to start viewing.');
      });
    };

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
        manifestLoadingTimeOut: 15000,
        levelLoadingTimeOut: 15000,
        fragLoadingTimeOut: 15000,
        manifestLoadingMaxRetry: 2,
        levelLoadingMaxRetry: 2,
        fragLoadingMaxRetry: 2,
      });
      hlsRef.current = hls;
      manifestTimer = setTimeout(failAttempt, 18000);

      hls.loadSource(playbackUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (settled) return;
        settled = true;
        if (manifestTimer) clearTimeout(manifestTimer);
        const parsedLevels = data.levels.map((lvl, idx) => ({
          index: idx,
          label: lvl.height ? `${lvl.height}p` : `Track ${idx + 1}`,
        }));
        setLevels(parsedLevels);
        setCurrentLevel(-1);
        tryPlay();
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          hls.destroy();
          if (hlsRef.current === hls) hlsRef.current = null;
          failAttempt();
        }
      });

      return () => {
        if (manifestTimer) clearTimeout(manifestTimer);
        hls.destroy();
        if (hlsRef.current === hls) hlsRef.current = null;
      };
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = playbackUrl;
      manifestTimer = setTimeout(failAttempt, 18000);
      const onMeta = () => {
        if (settled) return;
        settled = true;
        if (manifestTimer) clearTimeout(manifestTimer);
        tryPlay();
      };
      const onErr = () => failAttempt();
      video.addEventListener('loadedmetadata', onMeta);
      video.addEventListener('error', onErr);
      return () => {
        if (manifestTimer) clearTimeout(manifestTimer);
        video.removeEventListener('loadedmetadata', onMeta);
        video.removeEventListener('error', onErr);
        video.removeAttribute('src');
        video.load();
      };
    } else {
      setStatus('error');
      setStatusMessage('Your browser does not support HLS live playback.');
    }
  }, [activeStream, advanceFallback, loading, streamIndex, useRelay]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
    video.volume = volume;
  }, [muted, volume]);

  // Listen to native PiP & fullscreen events
  useEffect(() => {
    const video = videoRef.current as WebkitVideoElement | null;
    if (!video) return;

    const onEnterPiP = () => setIsInPiP(true);
    const onLeavePiP = () => {
      setIsInPiP(false);
      // If the user clicked "Back to tab" on the PiP window (video still playing) while minimized, restore inline player
      if (isMinimizedRef.current && !video.paused) {
        onRestoreRef.current();
      }
    };
    const onWebkitModeChange = () => {
      const inPip = video.webkitPresentationMode === 'picture-in-picture';
      setIsInPiP(inPip);
      if (!inPip && isMinimizedRef.current && !video.paused) {
        onRestoreRef.current();
      }
    };

    video.addEventListener('enterpictureinpicture', onEnterPiP);
    video.addEventListener('leavepictureinpicture', onLeavePiP);
    video.addEventListener('webkitpresentationmodechanged', onWebkitModeChange);

    return () => {
      video.removeEventListener('enterpictureinpicture', onEnterPiP);
      video.removeEventListener('leavepictureinpicture', onLeavePiP);
      video.removeEventListener('webkitpresentationmodechanged', onWebkitModeChange);
    };
  }, []);

  // Cleanup native PiP on unmount
  useEffect(() => {
    return () => {
      if (document.pictureInPictureElement) {
        document.exitPictureInPicture().catch(() => {});
      }
    };
  }, []);

  // Register MediaSession metadata & automatic PiP action handler for tab switching
  useEffect(() => {
    if (!('mediaSession' in navigator) || !channel) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: channel.name,
        artist: 'Ssegu TV Live',
        album: channel.category || 'Live Television',
      });
      navigator.mediaSession.setActionHandler('play', () => {
        videoRef.current?.play().catch(() => {});
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        videoRef.current?.pause();
      });
      if (onPrevChannel) {
        navigator.mediaSession.setActionHandler('previoustrack', onPrevChannel);
      }
      if (onNextChannel) {
        navigator.mediaSession.setActionHandler('nexttrack', onNextChannel);
      }
      if (autoPip) {
        navigator.mediaSession.setActionHandler(
          'enterpictureinpicture' as MediaSessionAction,
          () => {
            enterPiPInternal();
          }
        );
      }
    } catch {
      // Ignore MediaSession errors on unsupported browsers
    }
  }, [autoPip, channel, enterPiPInternal, onNextChannel, onPrevChannel]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    setMuted((prev) => !prev);
  };

  const handleVolumeChange = (nextVal: number) => {
    setVolume(nextVal);
    if (nextVal > 0 && muted) {
      setMuted(false);
    } else if (nextVal === 0 && !muted) {
      setMuted(true);
    }
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const togglePiP = async () => {
    if (isInPiP) {
      await exitPiPInternal();
    } else {
      const ok = await enterPiPInternal();
      if (ok) {
        onMinimize();
      }
    }
  };

  const handleLevelChange = (levelIdx: number) => {
    setCurrentLevel(levelIdx);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIdx;
    }
    setShowSettings(false);
  };

  const handleManualRetry = () => {
    setStreamIndex(0);
    setUseRelay(false);
    setStatus('loading');
    setStatusMessage('Reconnecting to broadcast...');
  };

  const handleClosePlayer = async () => {
    if (isInPiP) {
      await exitPiPInternal();
    }
    onClose();
  };

  const flag = countryCodeToFlag(channel?.countryCode);
  const countryLabel =
    channel?.countryName || (channel?.countryCode ? countryCodeToName(channel.countryCode) : '');

  const videoElement = (
    <video
      ref={videoRef}
      playsInline
      onClick={togglePlay}
      onPlaying={() => setStatus('playing')}
      onPause={() => {
        if (status !== 'error' && status !== 'nostream') {
          setStatus('paused');
        }
      }}
      onWaiting={() => {
        if (status === 'playing') {
          setStatusMessage('Buffering...');
        }
      }}
      className="w-full h-full object-contain cursor-pointer"
    />
  );

  // When navigated away from the player view:
  // Keep the exact same <video> element mounted so native PiP never drops,
  // or render a compact bottom-right floating mini-player if native PiP is not active.
  if (isMinimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 max-w-[calc(100vw-2rem)]">
        {/* Video host: 1x1 invisible when native PiP window is open, or 320px mini-player card when native PiP is inactive */}
        <div
          className={
            isInPiP
              ? 'w-px h-px opacity-0 pointer-events-none overflow-hidden fixed bottom-0 right-0'
              : 'w-80 sm:w-96 rounded-2xl overflow-hidden bg-[#11151E] border border-white/[0.14] shadow-2xl'
          }
        >
          {!isInPiP && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0E121A] border-b border-white/[0.07]">
              <div className="flex items-center gap-2 min-w-0">
                {channel && (
                  <ChannelMark
                    slug={channel.slug}
                    name={channel.name}
                    glyph={channel.glyph}
                    accentColor={channel.accentColor}
                    size="sm"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {channel?.name || 'Live TV'}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {status === 'playing' ? 'Live Mini Player' : statusMessage}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={togglePiP}
                  title="Pop out browser Picture-in-Picture"
                  aria-label="Pop out browser Picture-in-Picture"
                  className="w-7 h-7 flex items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-white/10"
                >
                  <PictureInPicture2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onRestore}
                  title="Return to player view"
                  aria-label="Return to player view"
                  className="w-7 h-7 flex items-center justify-center rounded-md text-slate-300 hover:text-white hover:bg-white/10"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleClosePlayer}
                  title="Close player"
                  aria-label="Close player"
                  className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-white hover:bg-white/10"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className={isInPiP ? 'w-full h-full' : 'relative aspect-video bg-black'}>
            {videoElement}
            {!isInPiP && (
              <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/85 to-transparent flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={status === 'playing' ? 'Pause' : 'Play'}
                    className="w-7 h-7 flex items-center justify-center rounded-md bg-white/15 hover:bg-white/25 text-white"
                  >
                    {status === 'playing' ? (
                      <Pause className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute' : 'Mute'}
                    className="w-7 h-7 flex items-center justify-center rounded-md bg-white/15 hover:bg-white/25 text-white"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onRestore}
                  className="px-2.5 py-1 rounded-md bg-[#0EA5E9] hover:bg-[#0284C7] text-[11px] font-semibold text-white"
                >
                  Return to Player
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Native PiP Active Dock Bar */}
        {isInPiP && (
          <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-[#11151E]/95 backdrop-blur-md border border-[#38BDF8]/35 shadow-2xl">
            <PictureInPicture2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate max-w-[160px]">
                {channel?.name || 'Live TV'}
              </p>
              <p className="text-[11px] text-slate-400">Playing in Picture-in-Picture</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await exitPiPInternal();
                onRestore();
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              Restore
            </button>
            <button
              type="button"
              onClick={handleClosePlayer}
              aria-label="Close live player"
              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label="Live broadcast player"
      className="bg-[#11151E] border border-white/[0.08] rounded-2xl overflow-hidden"
    >
      {/* Top Broadcast Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/[0.07] bg-[#0E121A]">
        <div className="flex items-center gap-3 min-w-0">
          {channel ? (
            <>
              <ChannelMark
                slug={channel.slug}
                name={channel.name}
                glyph={channel.glyph}
                accentColor={channel.accentColor}
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-bold text-white truncate">{channel.name}</h2>
                  {status === 'playing' && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-rose-400 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                      LIVE
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-400 truncate">
                  {flag && <span aria-hidden="true">{flag}</span>}
                  {countryLabel && (
                    <button
                      type="button"
                      onClick={() =>
                        channel.countrySlug &&
                        onSelectCountry?.(channel.countrySlug, countryLabel)
                      }
                      className={
                        channel.countrySlug && onSelectCountry
                          ? 'hover:text-[#38BDF8] transition-colors'
                          : ''
                      }
                    >
                      {countryLabel}
                    </button>
                  )}
                  {countryLabel && channel.category && <span aria-hidden="true">·</span>}
                  {channel.category && <span className="capitalize">{channel.category}</span>}
                  {activeStream?.quality && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-slate-300">
                        {activeStream.quality}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <Tv className="w-4 h-4 text-[#38BDF8]" />
              <span>Loading broadcast...</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onPrevChannel && (
            <button
              type="button"
              onClick={onPrevChannel}
              title="Previous channel"
              aria-label="Previous channel"
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#161B26] text-slate-300 hover:text-white hover:border-white/20 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          {onNextChannel && (
            <button
              type="button"
              onClick={onNextChannel}
              title="Next channel"
              aria-label="Next channel"
              className="w-9 h-9 flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#161B26] text-slate-300 hover:text-white hover:border-white/20 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
          {channel && (
            <button
              type="button"
              onClick={() => onToggleFavorite(channel)}
              title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
              aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
              className={`h-9 px-3 flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isFavorite
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                  : 'border-white/[0.08] bg-[#161B26] text-slate-300 hover:text-white'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">{isFavorite ? 'Saved' : 'Save'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAutoPip}
            title="Automatically open Picture-in-Picture when browsing other pages"
            className={`hidden md:inline-flex h-9 px-3 items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              autoPip
                ? 'border-[#38BDF8]/40 bg-[#0EA5E9]/15 text-[#38BDF8]'
                : 'border-white/[0.08] bg-[#161B26] text-slate-400 hover:text-white'
            }`}
          >
            <PictureInPicture2 className="w-3.5 h-3.5" />
            <span>Auto PiP</span>
          </button>
          <button
            type="button"
            onClick={togglePiP}
            title="Minimize to Picture-in-Picture"
            aria-label="Minimize to Picture-in-Picture"
            className="hidden sm:inline-flex h-9 px-2.5 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#161B26] text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleTheater}
            className="hidden lg:inline-flex h-9 px-3 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#161B26] text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {theaterMode ? 'Standard View' : 'Theater View'}
          </button>
          <button
            type="button"
            onClick={handleClosePlayer}
            aria-label="Close player"
            title="Close player"
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-white/[0.08] bg-[#161B26] text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Split: Video Stage + Related Channels */}
      <div className={`grid ${theaterMode ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px]'}`}>
        {/* Video Viewport */}
        <div
          ref={containerRef}
          className="relative aspect-video bg-black flex items-center justify-center group overflow-hidden"
        >
          {videoElement}

          {/* Status Overlay */}
          {(status === 'loading' || status === 'error' || status === 'nostream' || error) && (
            <div className="absolute inset-0 bg-[#080B10]/85 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10">
              {status === 'loading' && !error ? (
                <>
                  <Loader2 className="w-9 h-9 text-[#38BDF8] animate-spin mb-3" />
                  <p className="text-sm font-medium text-slate-200">{statusMessage}</p>
                  {channel && (
                    <p className="mt-1 text-xs text-slate-400">
                      {channel.name} ·{' '}
                      {streams.length > 0 ? `${streams.length} feeds available` : 'Checking signal'}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <Radio className="w-9 h-9 text-slate-400 mb-3" />
                  <p className="text-sm font-semibold text-slate-100 max-w-md">
                    {error || statusMessage}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400 max-w-md">
                    Try another feed server below, switch on Relay Mode, or tune into a related live channel.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleManualRetry}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-xs font-semibold transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry Feed
                    </button>
                    {activeStream && !useRelay && (
                      <button
                        type="button"
                        onClick={() => {
                          setUseRelay(true);
                          setStatus('loading');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1A2232] hover:bg-[#232D42] border border-white/10 text-slate-200 text-xs font-semibold transition-colors"
                      >
                        <Shield className="w-3.5 h-3.5 text-[#38BDF8]" />
                        Use Relay Proxy
                      </button>
                    )}
                    {onNextChannel && (
                      <button
                        type="button"
                        onClick={onNextChannel}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1A2232] hover:bg-[#232D42] border border-white/10 text-slate-200 text-xs font-semibold transition-colors"
                      >
                        Next Channel
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Bottom Control Overlay */}
          <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/55 to-transparent pt-10 pb-3 px-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={status === 'playing' ? 'Pause' : 'Play'}
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                {status === 'playing' ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute' : 'Mute'}
                  className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="Volume"
                  className="hidden sm:block w-20 accent-[#38BDF8] cursor-pointer"
                />
              </div>

              {streams.length > 0 && (
                <div className="hidden md:flex items-center gap-1 ml-2 pl-2 border-l border-white/15">
                  {streams.slice(0, 4).map((st, idx) => (
                    <button
                      key={`${st.id}-${idx}`}
                      type="button"
                      onClick={() => {
                        setUseRelay(false);
                        setStreamIndex(idx);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 ${
                        idx === streamIndex
                          ? 'bg-[#0EA5E9] text-white font-semibold'
                          : 'bg-white/10 text-slate-300 hover:bg-white/20'
                      }`}
                    >
                      Feed {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 relative">
              {activeStream && (
                <button
                  type="button"
                  onClick={() => setUseRelay((r) => !r)}
                  title="Toggle built-in stream relay if direct broadcast has network issues"
                  className={`h-9 px-2.5 flex items-center gap-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    useRelay
                      ? 'bg-[#0EA5E9]/25 text-[#38BDF8] border border-[#38BDF8]/40'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Relay</span>
                </button>
              )}

              {levels.length > 1 && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowSettings((s) => !s)}
                    aria-label="Video quality"
                    className="h-9 px-2.5 flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-mono transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>
                      {currentLevel === -1
                        ? 'Auto'
                        : levels.find((l) => l.index === currentLevel)?.label || 'Auto'}
                    </span>
                  </button>
                  {showSettings && (
                    <div className="absolute right-0 bottom-11 w-32 bg-[#141923] border border-white/15 rounded-xl p-1 shadow-xl z-30">
                      <button
                        type="button"
                        onClick={() => handleLevelChange(-1)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono ${
                          currentLevel === -1
                            ? 'bg-[#0EA5E9] text-white'
                            : 'text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        Auto
                      </button>
                      {levels.map((lvl) => (
                        <button
                          key={lvl.index}
                          type="button"
                          onClick={() => handleLevelChange(lvl.index)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-mono ${
                            currentLevel === lvl.index
                              ? 'bg-[#0EA5E9] text-white'
                              : 'text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={togglePiP}
                aria-label="Picture in Picture"
                title="Picture in Picture"
                className={`flex w-9 h-9 items-center justify-center rounded-lg transition-colors ${
                  isInPiP
                    ? 'bg-[#0EA5E9] text-white'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <PictureInPicture2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4" />
                ) : (
                  <Maximize className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Related / Up Next Channel Strip */}
        {!theaterMode && (
          <aside className="border-t xl:border-t-0 xl:border-l border-white/[0.07] bg-[#0F131B] flex flex-col max-h-[420px] xl:max-h-[480px]">
            <div className="px-4 py-3 border-b border-white/[0.06] flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-300 tracking-wide">
                More Channels Like This
              </h3>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                {detail?.related.length ?? 0}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto ssegu-scroll p-2 space-y-1">
              {loading && (!detail || detail.related.length === 0) ? (
                <div className="p-4 text-xs text-slate-500">Loading lineup...</div>
              ) : detail && detail.related.length > 0 ? (
                detail.related.map((rel) => (
                  <button
                    key={rel.slug}
                    type="button"
                    onClick={() => onSelectChannel(rel)}
                    className="w-full flex items-center gap-3 p-2 rounded-lg text-left hover:bg-white/[0.05] transition-colors group"
                  >
                    <ChannelMark
                      slug={rel.slug}
                      name={rel.name}
                      glyph={rel.glyph}
                      accentColor={rel.accentColor}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-200 group-hover:text-[#38BDF8] truncate">
                        {rel.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {countryCodeToFlag(rel.countryCode)}{' '}
                        {rel.countryName ||
                          (rel.countryCode ? countryCodeToName(rel.countryCode) : 'Live')}
                        {rel.category ? ` · ${rel.category}` : ''}
                      </p>
                    </div>
                    <Play className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#38BDF8] shrink-0" />
                  </button>
                ))
              ) : (
                <div className="p-4 text-xs text-slate-500">
                  Select any channel from the catalog below to switch feeds instantly.
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Mobile Server Switcher Strip */}
      {streams.length > 1 && (
        <div className="md:hidden px-4 py-2.5 border-t border-white/[0.06] bg-[#0D1118] flex items-center gap-2 overflow-x-auto ssegu-scroll">
          <span className="text-[11px] text-slate-500 shrink-0">Feeds:</span>
          {streams.slice(0, 6).map((st, idx) => (
            <button
              key={`${st.id}-m-${idx}`}
              type="button"
              onClick={() => {
                setUseRelay(false);
                setStreamIndex(idx);
              }}
              className={`px-2.5 py-1 rounded text-[11px] font-mono whitespace-nowrap shrink-0 ${
                idx === streamIndex
                  ? 'bg-[#0EA5E9] text-white font-semibold'
                  : 'bg-[#181F2D] text-slate-300'
              }`}
            >
              Server {idx + 1}
              {st.quality ? ` (${st.quality})` : ''}
            </button>
          ))}
        </div>
      )}
    </section>
  );
});
