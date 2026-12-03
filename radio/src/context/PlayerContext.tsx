import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { PlaybackStatus, RadioStation } from '../types.ts';

interface PlayerContextValue {
  currentStation: RadioStation | null;
  status: PlaybackStatus;
  errorMessage: string | null;
  volume: number;
  muted: boolean;
  favorites: string[];
  favoriteStations: RadioStation[];
  recentStations: RadioStation[];
  sleepMinutes: number | null;
  sleepRemainingSec: number | null;
  playStation: (station: RadioStation) => void;
  togglePlay: (station?: RadioStation) => void;
  stop: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  toggleFavorite: (station: RadioStation) => void;
  isFavorite: (stationId: string) => boolean;
  setSleepTimer: (minutes: number | null) => void;
  clearRecent: () => void;
}

const FAVORITES_KEY = 'ssegu_favorite_stations_v1';
const RECENT_KEY = 'ssegu_recent_stations_v1';

const PlayerContext = createContext<PlayerContextValue | null>(null);

function loadStoredStations(key: string): RadioStation[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const triedProxyRef = useRef(false);

  const [currentStation, setCurrentStation] = useState<RadioStation | null>(null);
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [volume, setVolumeState] = useState<number>(0.85);
  const [muted, setMuted] = useState<boolean>(false);
  const [favoriteStations, setFavoriteStations] = useState<RadioStation[]>(() => loadStoredStations(FAVORITES_KEY));
  const [recentStations, setRecentStations] = useState<RadioStation[]>(() => loadStoredStations(RECENT_KEY));
  const [sleepMinutes, setSleepMinutes] = useState<number | null>(null);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);

  const currentStationRef = useRef<RadioStation | null>(null);
  currentStationRef.current = currentStation;

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.volume = volume;
    audioRef.current = audio;

    const handlePlaying = () => {
      setStatus('playing');
      setErrorMessage(null);
    };

    const handleWaiting = () => {
      setStatus('connecting');
    };

    const handlePause = () => {
      setStatus((prev) => (prev === 'idle' || prev === 'error' ? prev : 'paused'));
    };

    const handleError = () => {
      const station = currentStationRef.current;
      if (station && !triedProxyRef.current && !audio.src.includes('/radio/api/stream')) {
        triedProxyRef.current = true;
        audio.src = `/radio/api/stream?url=${encodeURIComponent(station.streamUrl)}`;
        audio.load();
        audio.play().catch(() => {
          setStatus('error');
          setErrorMessage('This broadcast stream is temporarily offline.');
        });
        return;
      }
      setStatus('error');
      setErrorMessage('This broadcast stream is temporarily offline.');
    };

    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.src = '';
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepRemainingSec === null) return;
    if (sleepRemainingSec <= 0) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setStatus((prev) => (prev === 'playing' || prev === 'connecting' ? 'paused' : prev));
      setSleepMinutes(null);
      setSleepRemainingSec(null);
      return;
    }

    const timer = setInterval(() => {
      setSleepRemainingSec((prev) => (prev !== null ? Math.max(0, prev - 1) : null));
    }, 1000);

    return () => clearInterval(timer);
  }, [sleepRemainingSec]);

  const setSleepTimer = useCallback((minutes: number | null) => {
    if (!minutes || minutes <= 0) {
      setSleepMinutes(null);
      setSleepRemainingSec(null);
      return;
    }
    setSleepMinutes(minutes);
    setSleepRemainingSec(minutes * 60);
  }, []);

  const recordRecent = useCallback((station: RadioStation) => {
    setRecentStations((prev) => {
      const filtered = prev.filter((s) => s.id !== station.id);
      const next = [station, ...filtered].slice(0, 18);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const clearRecent = useCallback(() => {
    setRecentStations([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const playStation = useCallback(
    (station: RadioStation) => {
      const audio = audioRef.current;
      if (!audio) return;

      setCurrentStation(station);
      setStatus('connecting');
      setErrorMessage(null);
      recordRecent(station);

      const needsProxy = station.streamUrl.startsWith('http://') && !station.hls;
      triedProxyRef.current = needsProxy;
      const targetSrc = needsProxy
        ? `/radio/api/stream?url=${encodeURIComponent(station.streamUrl)}`
        : station.streamUrl;

      audio.pause();
      audio.src = targetSrc;
      audio.load();
      audio.play().catch(() => {
        if (!triedProxyRef.current) {
          triedProxyRef.current = true;
          audio.src = `/radio/api/stream?url=${encodeURIComponent(station.streamUrl)}`;
          audio.load();
          audio.play().catch(() => {
            setStatus('error');
            setErrorMessage('This broadcast stream is temporarily offline.');
          });
        } else {
          setStatus('error');
          setErrorMessage('This broadcast stream is temporarily offline.');
        }
      });
    },
    [recordRecent]
  );

  const togglePlay = useCallback(
    (station?: RadioStation) => {
      const audio = audioRef.current;
      if (!audio) return;

      if (station && (!currentStation || currentStation.id !== station.id)) {
        playStation(station);
        return;
      }

      if (!currentStation) return;

      if (status === 'playing' || status === 'connecting') {
        audio.pause();
        setStatus('paused');
      } else {
        setStatus('connecting');
        setErrorMessage(null);
        if (!audio.src) {
          playStation(currentStation);
          return;
        }
        audio.play().catch(() => {
          playStation(currentStation);
        });
      }
    },
    [currentStation, playStation, status]
  );

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.src = '';
    }
    setCurrentStation(null);
    setStatus('idle');
    setErrorMessage(null);
    setSleepMinutes(null);
    setSleepRemainingSec(null);
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
      if (clamped > 0 && audioRef.current.muted) {
        audioRef.current.muted = false;
        setMuted(false);
      }
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      if (audioRef.current) {
        audioRef.current.muted = next;
      }
      return next;
    });
  }, []);

  const toggleFavorite = useCallback((station: RadioStation) => {
    setFavoriteStations((prev) => {
      const exists = prev.some((s) => s.id === station.id);
      const next = exists ? prev.filter((s) => s.id !== station.id) : [station, ...prev];
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const favorites = favoriteStations.map((s) => s.id);
  const isFavorite = useCallback(
    (stationId: string) => favorites.includes(stationId),
    [favorites]
  );

  return (
    <PlayerContext.Provider
      value={{
        currentStation,
        status,
        errorMessage,
        volume,
        muted,
        favorites,
        favoriteStations,
        recentStations,
        sleepMinutes,
        sleepRemainingSec,
        playStation,
        togglePlay,
        stop,
        setVolume,
        toggleMute,
        toggleFavorite,
        isFavorite,
        setSleepTimer,
        clearRecent,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayerProvider');
  return ctx;
}
