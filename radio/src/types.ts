export interface RadioStation {
  id: string;
  slug: string;
  name: string;
  displayName: string;
  frequency: string | null;
  city: string | null;
  country: string;
  countryCode: string;
  region: string;
  language: string;
  tags: string[];
  codec: string;
  bitrate: number;
  hls: boolean;
  streamUrl: string;
  votes: number;
  favicon: string | null;
  homepage: string | null;
}

export interface CountrySummary {
  code: string;
  name: string;
  stationCount: number;
  region: string;
}

export type PlaybackStatus = 'idle' | 'connecting' | 'playing' | 'paused' | 'error';
