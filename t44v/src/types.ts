export interface ChannelItem {
  slug: string;
  name: string;
  glyph: string;
  countryCode: string;
  category?: string;
  programTitle?: string;
  rank?: number;
  accentColor?: string;
  countryName?: string;
  countrySlug?: string;
}

export interface StreamSource {
  id: string;
  url: string;
  streamType: string;
  quality: string | null;
}

export interface CategoryInfo {
  slug: string;
  name: string;
  count: number;
}

export interface CountryInfo {
  slug: string;
  name: string;
  flag: string;
  count: number;
}

export interface ContinentGroup {
  code: string;
  name: string;
  slug: string;
  countries: CountryInfo[];
}

export interface LanguageInfo {
  code: string;
  name: string;
  slug: string;
  channelCount: number;
}

export interface HomeSection {
  id: string;
  title: string;
  slug: string;
  channels: ChannelItem[];
}

export interface HomeResponse {
  featured: ChannelItem[];
  sections: HomeSection[];
  stats: {
    totalChannels: number;
    totalCountries: number;
    totalCategories: number;
    totalLanguages: number;
  };
}

export interface DirectoriesResponse {
  categories: CategoryInfo[];
  continents: ContinentGroup[];
  languages: LanguageInfo[];
}

export interface BrowseResponse {
  channels: ChannelItem[];
  page: number;
  totalPages: number;
  hasNext: boolean;
  totalItems?: number;
}

export interface ChannelDetailResponse {
  channel: ChannelItem;
  streams: StreamSource[];
  related: ChannelItem[];
}

export interface SearchResponse {
  channels: ChannelItem[];
  countries: CountryInfo[];
  categories: CategoryInfo[];
}

export type ActiveNav =
  | 'live'
  | 'trending'
  | 'new'
  | 'all'
  | 'countries'
  | 'categories'
  | 'languages'
  | 'favorites'
  | 'recent'
  | 'multiview'
  | 'country'
  | 'category'
  | 'language'
  | 'search'
  | 'takedown'
  | 'contact'
  | 'privacy'
  | 'disclosure'
  | 'terms';
