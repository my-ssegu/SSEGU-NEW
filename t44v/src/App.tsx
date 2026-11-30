import {
  Clock,
  Compass,
  Flame,
  Globe,
  Grid2x2,
  Heart,
  Languages,
  LayoutGrid,
  Loader2,
  Menu,
  Radio,
  Search,
  Shuffle,
  Sparkles,
  Tv,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdBanner } from './components/AdBanner';
import { ChannelCard } from './components/ChannelCard';
import { LegalPage } from './components/LegalPage';
import { LivePlayer, type LivePlayerHandle } from './components/LivePlayer';
import { MultiviewGrid } from './components/MultiviewGrid';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import type {
  ActiveNav,
  BrowseResponse,
  CategoryInfo,
  ChannelDetailResponse,
  ChannelItem,
  ContinentGroup,
  CountryInfo,
  DirectoriesResponse,
  HomeResponse,
  LanguageInfo,
  SearchResponse,
} from './types';

const APP_BASE = '/tv';
const API_BASE = import.meta.env.DEV ? '/api' : '/api/tv';

const FAVORITES_STORAGE_KEY = 'ssegu_tv_favorites_v1';
const RECENT_STORAGE_KEY = 'ssegu_tv_recent_v1';

const QUICK_GENRES = [
  { slug: 'news', label: 'News' },
  { slug: 'sports', label: 'Sports' },
  { slug: 'movies', label: 'Movies' },
  { slug: 'entertainment', label: 'Entertainment' },
  { slug: 'music', label: 'Music' },
  { slug: 'kids', label: 'Kids' },
  { slug: 'documentary', label: 'Documentary' },
  { slug: 'series', label: 'Series' },
  { slug: 'general', label: 'General' },
];

const QUICK_COUNTRIES = [
  { slug: 'uganda', label: 'Uganda', flag: '🇺🇬' },
  { slug: 'kenya', label: 'Kenya', flag: '🇰🇪' },
  { slug: 'south-africa', label: 'South Africa', flag: '🇿🇦' },
  { slug: 'ethiopia', label: 'Ethiopia', flag: '🇪🇹' },
  { slug: 'nigeria', label: 'Nigeria', flag: '🇳🇬' },
  { slug: 'united-states', label: 'United States', flag: '🇺🇸' },
  { slug: 'united-kingdom', label: 'United Kingdom', flag: '🇬🇧' },
  { slug: 'canada', label: 'Canada', flag: '🇨🇦' },
  { slug: 'germany', label: 'Germany', flag: '🇩🇪' },
  { slug: 'france', label: 'France', flag: '🇫🇷' },
  { slug: 'italy', label: 'Italy', flag: '🇮🇹' },
  { slug: 'india', label: 'India', flag: '🇮🇳' },
];

function readStoredChannels(key: string): ChannelItem[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [nav, setNav] = useState<ActiveNav>('live');
  const [activeSlug, setActiveSlug] = useState<string>('');
  const [activeTitle, setActiveTitle] = useState<string>('Featured Live TV');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Home & Directories state
  const [homeData, setHomeData] = useState<HomeResponse | null>(null);
  const [homeLoading, setHomeLoading] = useState(true);
  const [homeError, setHomeError] = useState<string | null>(null);
  const [directories, setDirectories] = useState<DirectoriesResponse | null>(null);
  const [dirFilter, setDirFilter] = useState('');

  // Paginated browse state
  const [browseData, setBrowseData] = useState<BrowseResponse | null>(null);
  const [browseLoading, setBrowseLoading] = useState(false);
  const [browseError, setBrowseError] = useState<string | null>(null);
  const [browsePage, setBrowsePage] = useState(1);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResponse | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSuggestDropdown, setShowSuggestDropdown] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchContainerRef = useRef<HTMLDivElement | null>(null);

  // Player state
  const livePlayerRef = useRef<LivePlayerHandle | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [playerViewActive, setPlayerViewActive] = useState(false);
  const [autoPip, setAutoPip] = useState(true);
  const [playerDetail, setPlayerDetail] = useState<ChannelDetailResponse | null>(null);
  const [playerLoading, setPlayerLoading] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [theaterMode, setTheaterMode] = useState(false);

  // Personalization
  const [favorites, setFavorites] = useState<ChannelItem[]>(() =>
    readStoredChannels(FAVORITES_STORAGE_KEY)
  );
  const [recent, setRecent] = useState<ChannelItem[]>(() =>
    readStoredChannels(RECENT_STORAGE_KEY)
  );
  const [multiviewSlots, setMultiviewSlots] = useState<(ChannelItem | null)[]>([
    null,
    null,
    null,
    null,
  ]);

  const favoriteSlugs = useMemo(() => new Set(favorites.map((c) => c.slug)), [favorites]);

  // Persist favorites & recent
  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recent));
    } catch {
      // Ignore storage quota errors
    }
  }, [recent]);

  // Load the lineup independently from optional directory metadata.
  const loadHome = useCallback(async () => {
    setHomeLoading(true);
    setHomeError(null);
    try {
      const cachedHome = (() => {
        try {
          const raw = localStorage.getItem('ssegu_tv_home_cache_v1');
          return raw ? (JSON.parse(raw) as HomeResponse) : null;
        } catch {
          return null;
        }
      })();

      let homeJson: HomeResponse | null = null;
      let lastError: unknown;
      for (let attempt = 0; attempt < 3 && !homeJson; attempt += 1) {
        try {
          const controller = new AbortController();
          const timeout = window.setTimeout(() => controller.abort(), 12000);
          try {
            const homeRes = await fetch(`${API_BASE}/home`, {
              signal: controller.signal,
              headers: { Accept: 'application/json' },
            });
            if (!homeRes.ok) throw new Error(`TV home API returned ${homeRes.status}`);
            homeJson = (await homeRes.json()) as HomeResponse;
            if (!homeJson || !Array.isArray(homeJson.featured) || !Array.isArray(homeJson.sections)) {
              throw new Error('TV home API returned an invalid lineup');
            }
          } finally {
            window.clearTimeout(timeout);
          }
        } catch (error) {
          lastError = error;
          if (attempt < 2) await new Promise((resolve) => window.setTimeout(resolve, 500 * (attempt + 1)));
        }
      }

      if (!homeJson) {
        if (cachedHome?.sections?.length) {
          homeJson = cachedHome;
          setHomeError('Showing your last saved lineup. Live updates are temporarily unavailable.');
        } else {
          throw lastError || new Error('Unable to fetch Ssegu TV catalog');
        }
      } else {
        try {
          localStorage.setItem('ssegu_tv_home_cache_v1', JSON.stringify(homeJson));
        } catch {
          // Keep the live lineup even when browser storage is unavailable.
        }
      }

      setHomeData(homeJson);

      // Directory metadata is optional: a directory outage must never hide the TV lineup.
      fetch(`${API_BASE}/directories`, { headers: { Accept: 'application/json' } })
        .then(async (dirRes) => {
          if (!dirRes.ok) return;
          const dirJson = (await dirRes.json()) as DirectoriesResponse;
          setDirectories(dirJson);
        })
        .catch(() => {
          // The directory views can load again on a later visit; home TV remains available.
        });

      setMultiviewSlots((prev) => {
        if (prev.some(Boolean)) return prev;
        return [
          homeJson!.featured[0] || null,
          homeJson!.featured[1] || null,
          homeJson!.featured[2] || null,
          homeJson!.featured[3] || null,
        ];
      });
    } catch (error) {
      console.error('[Ssegu TV] Home lineup failed:', error);
      setHomeError('Could not load the live TV lineup. Please try refreshing.');
    } finally {
      setHomeLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  // Keyboard shortcut Cmd/Ctrl+K for search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Close search suggest dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestDropdown(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Debounced search fetch
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = (await res.json()) as SearchResponse;
          setSearchResults(data);
        }
      } catch {
        // Ignore transient search error
      } finally {
        setSearchLoading(false);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load paginated browse views when nav/slug/page changes
  useEffect(() => {
    const browseModes = new Set([
      'trending',
      'new',
      'all',
      'category',
      'country',
      'language',
    ]);
    if (!browseModes.has(nav)) return;

    let cancelled = false;
    setBrowseLoading(true);
    setBrowseError(null);

    const qs = new URLSearchParams({
      mode: nav,
      page: String(browsePage),
    });
    if (activeSlug) qs.set('slug', activeSlug);

    fetch(`${API_BASE}/browse?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed'))))
      .then((data: BrowseResponse) => {
        if (!cancelled) {
          setBrowseData(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBrowseError('Unable to load channels for this section right now.');
        }
      })
      .finally(() => {
        if (!cancelled) setBrowseLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [nav, activeSlug, browsePage]);

  // Select and tune into a channel
  const tuneChannel = useCallback((channel: ChannelItem) => {
    setSelectedSlug(channel.slug);
    setPlayerViewActive(true);
    setPlayerLoading(true);
    setPlayerError(null);
    setShowSuggestDropdown(false);
    setMobileMenuOpen(false);
    livePlayerRef.current?.exitPictureInPicture();

    // Update recently watched
    setRecent((prev) => {
      const next = [channel, ...prev.filter((c) => c.slug !== channel.slug)];
      return next.slice(0, 36);
    });

    fetch(`${API_BASE}/channels/${encodeURIComponent(channel.slug)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Not found'))))
      .then((data: ChannelDetailResponse) => {
        setPlayerDetail(data);
      })
      .catch(() => {
        setPlayerError('Could not retrieve live stream feeds for this channel.');
      })
      .finally(() => {
        setPlayerLoading(false);
      });

    if (window.location.pathname !== `${APP_BASE}/watch/${channel.slug}`) {
      window.history.replaceState(null, '', `${APP_BASE}/watch/${encodeURIComponent(channel.slug)}`);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Hydrate route from URL path on initial mount (supports all sitemap.xml URLs)
  useEffect(() => {
    const pathname = window.location.pathname.replace(/^\/tv(?=\/|$)/, '').replace(/\/+$/, '') || '/';
    const watchMatch = pathname.match(/^\/watch\/([a-z0-9-]+)$/i);
    if (watchMatch) {
      const slug = watchMatch[1].toLowerCase();
      tuneChannel({
        slug,
        name: slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        glyph: 'tv',
        countryCode: '',
      });
      return;
    }
    const countryMatch = pathname.match(/^\/country\/([a-z0-9-]+)$/i);
    if (countryMatch) {
      const slug = countryMatch[1].toLowerCase();
      setNav('country');
      setActiveSlug(slug);
      setActiveTitle(`${slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} Live TV`);
      return;
    }
    const catMatch = pathname.match(/^\/category\/([a-z0-9-]+)$/i);
    if (catMatch) {
      const slug = catMatch[1].toLowerCase();
      setNav('category');
      setActiveSlug(slug);
      setActiveTitle(`${slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} Channels`);
      return;
    }
    const langMatch = pathname.match(/^\/language\/([a-z0-9-]+)$/i);
    if (langMatch) {
      const slug = langMatch[1].toLowerCase();
      setNav('language');
      setActiveSlug(slug);
      setActiveTitle(`${slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} Channels`);
      return;
    }
    if (pathname === '/trending') {
      setNav('trending');
      setActiveTitle('Trending Worldwide');
    } else if (pathname === '/countries') {
      setNav('countries');
      setActiveTitle('Broadcasts by Country');
    } else if (pathname === '/categories') {
      setNav('categories');
      setActiveTitle('Browse by Genre');
    } else if (pathname === '/languages') {
      setNav('languages');
      setActiveTitle('Browse by Language');
    } else if (pathname === '/multiview') {
      setNav('multiview');
      setActiveTitle('Multiview Studio');
    } else if (pathname === '/takedown') {
      setNav('takedown');
      setActiveTitle('Takedown Request');
    } else if (pathname === '/contact') {
      setNav('contact');
      setActiveTitle('Contact Ssegu TV');
    } else if (pathname === '/privacy') {
      setNav('privacy');
      setActiveTitle('Privacy Policy');
    } else if (pathname === '/disclosure') {
      setNav('disclosure');
      setActiveTitle('Disclosure');
    } else if (pathname === '/terms') {
      setNav('terms');
      setActiveTitle('Terms of Service');
    }
  }, [tuneChannel]);

  const toggleFavorite = useCallback((channel: ChannelItem) => {
    setFavorites((prev) => {
      const exists = prev.some((c) => c.slug === channel.slug);
      if (exists) {
        return prev.filter((c) => c.slug !== channel.slug);
      }
      return [channel, ...prev];
    });
  }, []);

  const navigateTo = useCallback(
    (nextNav: ActiveNav, slug = '', title = '') => {
      // Trigger browser-native Picture-in-Picture synchronously when navigating away from the active player view
      if (selectedSlug && playerViewActive) {
        if (nextNav === 'multiview') {
          setSelectedSlug(null);
          setPlayerDetail(null);
          setPlayerViewActive(false);
          livePlayerRef.current?.exitPictureInPicture();
        } else {
          if (autoPip) {
            void livePlayerRef.current?.enterPictureInPicture();
          }
          setPlayerViewActive(false);
        }
      }

      setNav(nextNav);
      setActiveSlug(slug);
      setBrowsePage(1);
      setDirFilter('');
      setMobileMenuOpen(false);
      if (title) {
        setActiveTitle(title);
      } else if (nextNav === 'live') {
        setActiveTitle('Featured Live TV');
      } else if (nextNav === 'trending') {
        setActiveTitle('Trending Worldwide');
      } else if (nextNav === 'new') {
        setActiveTitle('Newly Added Channels');
      } else if (nextNav === 'all') {
        setActiveTitle('Complete Channel Directory');
      } else if (nextNav === 'countries') {
        setActiveTitle('Broadcasts by Country');
      } else if (nextNav === 'categories') {
        setActiveTitle('Browse by Genre');
      } else if (nextNav === 'languages') {
        setActiveTitle('Browse by Language');
      } else if (nextNav === 'favorites') {
        setActiveTitle('Your Saved Channels');
      } else if (nextNav === 'recent') {
        setActiveTitle('Recently Watched');
      } else if (nextNav === 'multiview') {
        setActiveTitle('Multiview Studio');
      } else if (nextNav === 'takedown') {
        setActiveTitle('Takedown Request');
      } else if (nextNav === 'contact') {
        setActiveTitle('Contact Ssegu TV');
      } else if (nextNav === 'privacy') {
        setActiveTitle('Privacy Policy');
      } else if (nextNav === 'disclosure') {
        setActiveTitle('Disclosure');
      } else if (nextNav === 'terms') {
        setActiveTitle('Terms of Service');
      }

      const nextPath =
        nextNav === 'live'
          ? '/'
          : nextNav === 'country' && slug
            ? `/country/${encodeURIComponent(slug)}`
            : nextNav === 'category' && slug
              ? `/category/${encodeURIComponent(slug)}`
              : nextNav === 'language' && slug
                ? `/language/${encodeURIComponent(slug)}`
                : [
                      'trending',
                      'countries',
                      'categories',
                      'languages',
                      'multiview',
                      'takedown',
                      'contact',
                      'privacy',
                      'disclosure',
                      'terms',
                    ].includes(nextNav)
                  ? `/${nextNav}`
                  : '/';
      window.history.replaceState(null, '', `${APP_BASE}${nextPath === '/' ? '/' : nextPath}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [autoPip, playerViewActive, selectedSlug]
  );

  const handleSurpriseMe = async () => {
    try {
      const res = await fetch(`${API_BASE}/surprise`);
      if (res.ok) {
        const data = (await res.json()) as { channel: ChannelItem };
        if (data.channel) {
          tuneChannel(data.channel);
        }
      }
    } catch {
      if (homeData?.featured[0]) {
        tuneChannel(homeData.featured[0]);
      }
    }
  };

  // Current flat pool of channels for prev/next zapper and multiview picker
  const activeChannelPool = useMemo(() => {
    if (nav === 'search' && searchResults) return searchResults.channels;
    if (nav === 'favorites') return favorites;
    if (nav === 'recent') return recent;
    if (browseData && ['trending', 'new', 'all', 'category', 'country', 'language'].includes(nav)) {
      return browseData.channels;
    }
    if (homeData) {
      const merged = [
        ...homeData.featured,
        ...homeData.sections.flatMap((s) => s.channels),
      ];
      const seen = new Set<string>();
      return merged.filter((c) => {
        if (seen.has(c.slug)) return false;
        seen.add(c.slug);
        return true;
      });
    }
    return [];
  }, [nav, searchResults, favorites, recent, browseData, homeData]);

  const handleZap = (direction: -1 | 1) => {
    if (!selectedSlug || activeChannelPool.length === 0) return;
    const idx = activeChannelPool.findIndex((c) => c.slug === selectedSlug);
    if (idx === -1) {
      tuneChannel(activeChannelPool[0]);
      return;
    }
    const nextIdx = (idx + direction + activeChannelPool.length) % activeChannelPool.length;
    tuneChannel(activeChannelPool[nextIdx]);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    if (selectedSlug && playerViewActive) {
      if (autoPip) {
        void livePlayerRef.current?.enterPictureInPicture();
      }
      setPlayerViewActive(false);
    }
    setShowSuggestDropdown(false);
    setNav('search');
    setActiveTitle(`Results for "${searchQuery.trim()}"`);
  };

  const filteredContinents = useMemo(() => {
    if (!directories) return [];
    const q = dirFilter.trim().toLowerCase();
    if (!q) return directories.continents;
    return directories.continents
      .map((cont) => ({
        ...cont,
        countries: cont.countries.filter((c) => c.name.toLowerCase().includes(q)),
      }))
      .filter((cont) => cont.countries.length > 0);
  }, [directories, dirFilter]);

  const filteredLanguages = useMemo(() => {
    if (!directories) return [];
    const q = dirFilter.trim().toLowerCase();
    if (!q) return directories.languages;
    return directories.languages.filter((l) => l.name.toLowerCase().includes(q));
  }, [directories, dirFilter]);

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-14 bg-[#0D1119]/95 backdrop-blur-md border-b border-white/[0.07] px-4 lg:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle channel menu"
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.06]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigateTo('live')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded-md"
          >
            <span className="w-7 h-7 rounded-lg bg-[#0EA5E9] flex items-center justify-center text-white">
              <Tv className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Ssegu TV
            </span>
          </button>
        </div>

        {/* Zone 2: 5 Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {[
            { id: 'live' as const, label: 'Live TV' },
            { id: 'countries' as const, label: 'Countries' },
            { id: 'categories' as const, label: 'Categories' },
            { id: 'languages' as const, label: 'Languages' },
            { id: 'multiview' as const, label: 'Multiview' },
          ].map((item) => {
            const active =
              nav === item.id ||
              (item.id === 'countries' && nav === 'country') ||
              (item.id === 'categories' && nav === 'category') ||
              (item.id === 'languages' && nav === 'language');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`relative py-4 transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#38BDF8] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleSurpriseMe}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Surprise Me</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Shell */}
      <div className="flex-1 flex min-h-0">
        {/* Left Navigation Rail */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-0 top-14 z-30 flex' : 'hidden'
          } lg:static lg:flex lg:w-[248px] shrink-0 bg-[#0D1119] border-r border-white/[0.07] flex-col`}
        >
          <div className="flex-1 overflow-y-auto ssegu-scroll p-4 space-y-6">
            {/* Primary Feeds */}
            <div>
              <p className="px-2.5 mb-2 text-xs font-semibold text-slate-500">Channels</p>
              <div className="space-y-0.5">
                {[
                  { id: 'live' as const, label: 'Featured Live', icon: Radio },
                  { id: 'trending' as const, label: 'Trending Now', icon: Flame },
                  { id: 'new' as const, label: 'New Channels', icon: Sparkles },
                  { id: 'all' as const, label: 'All Channels', icon: LayoutGrid },
                  { id: 'multiview' as const, label: 'Multiview 2×2', icon: Grid2x2 },
                ].map((item) => {
                  const Icon = item.icon;
                  const isActive = nav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#161E2E] text-[#38BDF8]'
                          : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Your Library */}
            <div>
              <p className="px-2.5 mb-2 text-xs font-semibold text-slate-500">Your Lineup</p>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => navigateTo('favorites')}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    nav === 'favorites'
                      ? 'bg-[#161E2E] text-[#38BDF8]'
                      : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Heart className="w-4 h-4 shrink-0" />
                    <span className="truncate">Favorites</span>
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {favorites.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('recent')}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    nav === 'recent'
                      ? 'bg-[#161E2E] text-[#38BDF8]'
                      : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Clock className="w-4 h-4 shrink-0" />
                    <span className="truncate">Recently Watched</span>
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {recent.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Quick Genres */}
            <div>
              <div className="px-2.5 mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">Genres</p>
                <button
                  type="button"
                  onClick={() => navigateTo('categories')}
                  className="text-xs text-[#38BDF8] hover:underline"
                >
                  All 29
                </button>
              </div>
              <div className="space-y-0.5">
                {QUICK_GENRES.map((g) => {
                  const isActive = nav === 'category' && activeSlug === g.slug;
                  return (
                    <button
                      key={g.slug}
                      type="button"
                      onClick={() => navigateTo('category', g.slug, `${g.label} Channels`)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
                        isActive
                          ? 'bg-[#161E2E] text-[#38BDF8] font-medium'
                          : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5 shrink-0 opacity-70" />
                      <span className="truncate">{g.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Countries */}
            <div>
              <div className="px-2.5 mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">Regions</p>
                <button
                  type="button"
                  onClick={() => navigateTo('countries')}
                  className="text-xs text-[#38BDF8] hover:underline"
                >
                  All
                </button>
              </div>
              <div className="space-y-0.5">
                {QUICK_COUNTRIES.map((c) => {
                  const isActive = nav === 'country' && activeSlug === c.slug;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => navigateTo('country', c.slug, `${c.label} Live TV`)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] transition-colors ${
                        isActive
                          ? 'bg-[#161E2E] text-[#38BDF8] font-medium'
                          : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                      }`}
                    >
                      <span aria-hidden="true" className="text-sm leading-none">
                        {c.flag}
                      </span>
                      <span className="truncate">{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-white/[0.06] space-y-3">
            <PWAInstallButton />
            <p className="text-[11px] text-slate-500 text-center">
              Ssegu TV Worldwide Broadcast Hub
            </p>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 space-y-8">
          {/* Workspace Search & Coverage Strip */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div ref={searchContainerRef} className="relative flex-1 max-w-2xl">
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onFocus={() => setShowSuggestDropdown(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestDropdown(true);
                  }}
                  placeholder="Search 13,700+ live TV channels, countries, or genres..."
                  className="w-full h-11 pl-10 pr-24 rounded-xl bg-[#12161F] border border-white/[0.09] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] transition-colors"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSearchResults(null);
                      }}
                      className="p-1 text-slate-400 hover:text-white"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-[#1A2130] hover:bg-[#232C40] text-xs font-medium text-slate-200 transition-colors"
                  >
                    Search
                  </button>
                </div>
              </form>

              {/* Live Suggest Dropdown */}
              {showSuggestDropdown && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-12 z-30 bg-[#121722] border border-white/[0.12] rounded-xl shadow-2xl overflow-hidden max-h-[420px] overflow-y-auto ssegu-scroll">
                  {searchLoading ? (
                    <div className="p-4 flex items-center gap-2 text-xs text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin text-[#38BDF8]" />
                      Searching global channels...
                    </div>
                  ) : searchResults &&
                    (searchResults.channels.length > 0 ||
                      searchResults.countries.length > 0 ||
                      searchResults.categories.length > 0) ? (
                    <div className="p-2 space-y-2">
                      {searchResults.countries.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold text-slate-500">
                            Countries
                          </p>
                          <div className="flex flex-wrap gap-1.5 px-2 pb-1">
                            {searchResults.countries.map((c) => (
                              <button
                                key={c.slug}
                                type="button"
                                onClick={() => {
                                  setShowSuggestDropdown(false);
                                  navigateTo('country', c.slug, `${c.name} Live TV`);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#1A2130] hover:bg-[#0EA5E9]/20 text-xs text-slate-200 hover:text-[#38BDF8]"
                              >
                                {c.flag} {c.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {searchResults.categories.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold text-slate-500">
                            Genres
                          </p>
                          <div className="flex flex-wrap gap-1.5 px-2 pb-1">
                            {searchResults.categories.map((cat) => (
                              <button
                                key={cat.slug}
                                type="button"
                                onClick={() => {
                                  setShowSuggestDropdown(false);
                                  navigateTo('category', cat.slug, `${cat.name} Channels`);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#1A2130] hover:bg-[#0EA5E9]/20 text-xs text-slate-200 hover:text-[#38BDF8]"
                              >
                                {cat.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {searchResults.channels.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold text-slate-500">
                            Channels
                          </p>
                          {searchResults.channels.slice(0, 10).map((ch) => (
                            <button
                              key={ch.slug}
                              type="button"
                              onClick={() => tuneChannel(ch)}
                              className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-left hover:bg-white/[0.06] text-xs"
                            >
                              <span className="font-medium text-slate-100 truncate">
                                {ch.name}
                              </span>
                              <span className="text-slate-500 font-mono text-[11px] shrink-0 ml-2">
                                {ch.countryCode || 'LIVE'}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 text-xs text-slate-400">
                      No channels matched "{searchQuery}". Try another station or country name.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Clean Unboxed Catalog Coverage Stats + Mobile Install Trigger */}
            <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
              {homeData && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  <span className="font-mono tabular-nums text-slate-200 font-medium">
                    {homeData.stats.totalChannels.toLocaleString()}
                  </span>{' '}
                  channels
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-200 font-medium">
                    {homeData.stats.totalCountries}
                  </span>{' '}
                  countries
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-slate-200 font-medium">
                    {homeData.stats.totalLanguages}
                  </span>{' '}
                  languages
                </div>
              )}
              <div className="lg:hidden">
                <PWAInstallButton />
              </div>
            </div>
          </div>

          {/* Active Live Player Stage (stays mounted in PiP/mini mode when navigated away) */}
          {selectedSlug && (
            <>
              <LivePlayer
                ref={livePlayerRef}
                detail={playerDetail}
                loading={playerLoading}
                error={playerError}
                isFavorite={favoriteSlugs.has(selectedSlug)}
                theaterMode={theaterMode}
                isMinimized={!playerViewActive}
                autoPip={autoPip}
                onToggleAutoPip={() => setAutoPip((v) => !v)}
                onMinimize={() => setPlayerViewActive(false)}
                onRestore={() => {
                  setPlayerViewActive(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onToggleTheater={() => setTheaterMode((t) => !t)}
                onToggleFavorite={toggleFavorite}
                onSelectChannel={tuneChannel}
                onClose={() => {
                  setSelectedSlug(null);
                  setPlayerDetail(null);
                  setPlayerViewActive(false);
                }}
                onPrevChannel={() => handleZap(-1)}
                onNextChannel={() => handleZap(1)}
                onSelectCountry={(countrySlug, countryName) =>
                  navigateTo('country', countrySlug, `${countryName} Live TV`)
                }
              />
              {playerViewActive && <AdBanner slotKey="player-ad" />}
            </>
          )}

          {/* View Switcher */}
          {nav === 'takedown' ||
          nav === 'contact' ||
          nav === 'privacy' ||
          nav === 'disclosure' ||
          nav === 'terms' ? (
            <LegalPage section={nav} onNavigate={(next) => navigateTo(next)} />
          ) : nav === 'multiview' ? (
            <MultiviewGrid
              slots={multiviewSlots}
              availableChannels={activeChannelPool}
              onAssignSlot={(idx, ch) =>
                setMultiviewSlots((prev) => prev.map((item, i) => (i === idx ? ch : item)))
              }
              onExpandChannel={(ch) => {
                navigateTo('live');
                tuneChannel(ch);
              }}
            />
          ) : nav === 'countries' ? (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-white">Broadcasts by Country</h1>
                  <p className="text-sm text-slate-400 mt-1">
                    Select any country or territory to browse its live television stations.
                  </p>
                </div>
                <input
                  type="search"
                  value={dirFilter}
                  onChange={(e) => setDirFilter(e.target.value)}
                  placeholder="Filter countries..."
                  className="h-10 px-3.5 rounded-lg bg-[#12161F] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] sm:w-64"
                />
              </div>

              {!directories ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-14 rounded-xl bg-[#12161F] border border-white/[0.05] animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-8">
                  {filteredContinents.map((cont: ContinentGroup) => (
                    <div key={cont.code} className="space-y-3">
                      <h2 className="text-base font-semibold text-slate-200 border-b border-white/[0.06] pb-2">
                        {cont.name}
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
                        {cont.countries.map((c: CountryInfo) => (
                          <button
                            key={c.slug}
                            type="button"
                            onClick={() => navigateTo('country', c.slug, `${c.name} Live TV`)}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#12161F] border border-white/[0.07] hover:bg-[#171E2C] hover:border-[#38BDF8]/40 text-left transition-colors"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span className="text-base leading-none shrink-0" aria-hidden="true">
                                {c.flag}
                              </span>
                              <span className="text-sm font-medium text-slate-200 truncate">
                                {c.name}
                              </span>
                            </span>
                            <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                              {c.count.toLocaleString()}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : nav === 'categories' ? (
            <section className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-white">Browse by Genre</h1>
                <p className="text-sm text-slate-400 mt-1">
                  Explore live news desks, cinema streams, international sports, music, and documentary networks.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                {(directories?.categories ||
                  QUICK_GENRES.map((g) => ({ slug: g.slug, name: g.label, count: 0 }))).map(
                  (cat: CategoryInfo) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => navigateTo('category', cat.slug, `${cat.name} Channels`)}
                      className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#12161F] border border-white/[0.07] hover:bg-[#171E2C] hover:border-[#38BDF8]/40 text-left transition-colors"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-lg bg-[#0EA5E9]/15 text-[#38BDF8] flex items-center justify-center shrink-0">
                          <Globe className="w-4 h-4" />
                        </span>
                        <span className="text-sm font-semibold text-slate-100 truncate">
                          {cat.name}
                        </span>
                      </span>
                      {cat.count > 0 && (
                        <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                          {cat.count.toLocaleString()}
                        </span>
                      )}
                    </button>
                  )
                )}
              </div>
            </section>
          ) : nav === 'languages' ? (
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-white">Browse by Language</h1>
                  <p className="text-sm text-slate-400 mt-1">
                    Tune into live television broadcasting in over 120 world languages.
                  </p>
                </div>
                <input
                  type="search"
                  value={dirFilter}
                  onChange={(e) => setDirFilter(e.target.value)}
                  placeholder="Filter languages..."
                  className="h-10 px-3.5 rounded-lg bg-[#12161F] border border-white/[0.08] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8] sm:w-64"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
                {filteredLanguages.map((lang: LanguageInfo) => (
                  <button
                    key={lang.slug}
                    type="button"
                    onClick={() => navigateTo('language', lang.slug, `${lang.name} Channels`)}
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#12161F] border border-white/[0.07] hover:bg-[#171E2C] hover:border-[#38BDF8]/40 text-left transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Languages className="w-4 h-4 text-[#38BDF8] shrink-0" />
                      <span className="text-sm font-medium text-slate-100 truncate">
                        {lang.name}
                      </span>
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                      {lang.channelCount.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ) : nav === 'favorites' || nav === 'recent' ? (
            <section className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold text-white">{activeTitle}</h1>
                <p className="text-sm text-slate-400 mt-1">
                  {nav === 'favorites'
                    ? 'Channels you saved for instant one-click access.'
                    : 'Your most recently tuned live broadcasts.'}
                </p>
              </div>
              {(nav === 'favorites' ? favorites : recent).length === 0 ? (
                <div className="p-10 rounded-2xl bg-[#12161F] border border-white/[0.07] text-center space-y-3">
                  <Tv className="w-8 h-8 text-slate-500 mx-auto" />
                  <p className="text-sm font-medium text-slate-200">
                    {nav === 'favorites'
                      ? 'No saved channels yet'
                      : 'No watch history yet'}
                  </p>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    {nav === 'favorites'
                      ? 'Click the heart button on any channel card or inside the live player to build your lineup.'
                      : 'Start watching any live station and it will appear here automatically.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo('live')}
                    className="px-4 py-2 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-xs font-semibold transition-colors"
                  >
                    Explore Live TV
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {(nav === 'favorites' ? favorites : recent).map((ch) => (
                    <ChannelCard
                      key={ch.slug}
                      channel={ch}
                      isActive={selectedSlug === ch.slug}
                      isFavorite={favoriteSlugs.has(ch.slug)}
                      onSelect={tuneChannel}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : nav === 'search' ? (
            <section className="space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-white">{activeTitle}</h1>
                  <p className="text-xs text-slate-400 mt-1">
                    {searchLoading
                      ? 'Searching worldwide index...'
                      : `${searchResults?.channels.length ?? 0} channels matched`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('live')}
                  className="text-xs font-medium text-[#38BDF8] hover:underline"
                >
                  Back to Live TV
                </button>
              </div>

              {searchLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-20 rounded-xl bg-[#12161F] border border-white/[0.05] animate-pulse"
                    />
                  ))}
                </div>
              ) : searchResults && searchResults.channels.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {searchResults.channels.map((ch) => (
                    <ChannelCard
                      key={ch.slug}
                      channel={ch}
                      isActive={selectedSlug === ch.slug}
                      isFavorite={favoriteSlugs.has(ch.slug)}
                      onSelect={tuneChannel}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-10 rounded-2xl bg-[#12161F] border border-white/[0.07] text-center space-y-3">
                  <p className="text-sm text-slate-300">
                    No channels matched "{searchQuery}".
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo('all')}
                    className="px-4 py-2 rounded-lg bg-[#1A2130] text-xs font-semibold text-white hover:bg-[#232D40]"
                  >
                    Browse Full Directory
                  </button>
                </div>
              )}
            </section>
          ) : nav === 'live' ? (
            <div className="space-y-10">
              {/* Hero Title + Genre Filter Strip */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                      Live Television, Worldwide
                    </h1>
                    <p className="text-sm text-slate-400 mt-1.5 max-w-2xl">
                      Stream live news, sports, cinema, music, and regional stations across the globe on Ssegu TV.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('all')}
                    className="text-xs font-semibold text-[#38BDF8] hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
                  >
                    Browse all {homeData?.stats.totalChannels.toLocaleString() || '13,700+'} channels →
                  </button>
                </div>

                {/* Interactive Segmented Genre Bar */}
                <div className="flex items-center gap-1.5 overflow-x-auto ssegu-scroll pb-1">
                  <button
                    type="button"
                    onClick={() => navigateTo('live')}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0EA5E9] text-white whitespace-nowrap shrink-0"
                  >
                    All Live
                  </button>
                  {QUICK_GENRES.map((g) => (
                    <button
                      key={g.slug}
                      type="button"
                      onClick={() => navigateTo('category', g.slug, `${g.label} Channels`)}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#12161F] border border-white/[0.07] text-slate-300 hover:text-white hover:border-white/20 transition-colors whitespace-nowrap shrink-0"
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {homeLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-20 rounded-xl bg-[#12161F] border border-white/[0.05] animate-pulse"
                    />
                  ))}
                </div>
              ) : homeError && !homeData ? (
                <div className="p-8 rounded-2xl bg-[#12161F] border border-white/[0.07] text-center space-y-3">
                  <p className="text-sm text-slate-300">{homeError}</p>
                  <button type="button" onClick={loadHome} className="px-4 py-2 rounded-lg bg-[#0EA5E9] text-white text-xs font-semibold">Reload Channels</button>
                </div>
              ) : (
                <>
                {homeError && <p role="status" className="text-xs text-amber-300">{homeError}</p>}
                {homeData?.sections.map((section) => (
                  <section key={section.id} className="space-y-4">
                    <div className="flex items-center justify-between gap-4 border-b border-white/[0.06] pb-2.5">
                      <h2 className="text-lg font-bold text-white">{section.title}</h2>
                      <button
                        type="button"
                        onClick={() =>
                          section.slug === 'all'
                            ? navigateTo('all')
                            : section.slug === 'live'
                              ? navigateTo('trending')
                              : navigateTo('category', section.slug, `${section.title}`)
                        }
                        className="text-xs font-medium text-[#38BDF8] hover:underline whitespace-nowrap shrink-0"
                      >
                        View more
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {section.channels.map((ch) => (
                        <ChannelCard
                          key={`${section.id}-${ch.slug}`}
                          channel={ch}
                          isActive={selectedSlug === ch.slug}
                          isFavorite={favoriteSlugs.has(ch.slug)}
                          onSelect={tuneChannel}
                          onToggleFavorite={toggleFavorite}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                </>
              )}
            </div>
          ) : (
            /* Paginated Directory Views: trending, new, all, category, country, language */
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-white">{activeTitle}</h1>
                  <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
                    Page {browsePage}
                    {browseData?.totalPages && browseData.totalPages > 1
                      ? ` of ${browseData.totalPages.toLocaleString()}`
                      : ''}
                    {browseData?.totalItems
                      ? ` · ${browseData.totalItems.toLocaleString()} total channels`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={browsePage <= 1 || browseLoading}
                    onClick={() => setBrowsePage((p) => Math.max(1, p - 1))}
                    className="px-3.5 py-2 rounded-lg bg-[#12161F] border border-white/[0.08] text-xs font-medium text-slate-200 disabled:opacity-40 hover:bg-[#181E2C] transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={!browseData?.hasNext || browseLoading}
                    onClick={() => setBrowsePage((p) => p + 1)}
                    className="px-3.5 py-2 rounded-lg bg-[#12161F] border border-white/[0.08] text-xs font-medium text-slate-200 disabled:opacity-40 hover:bg-[#181E2C] transition-colors"
                  >
                    Next Page
                  </button>
                </div>
              </div>

              {browseLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {Array.from({ length: 15 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-20 rounded-xl bg-[#12161F] border border-white/[0.05] animate-pulse"
                    />
                  ))}
                </div>
              ) : browseError ? (
                <div className="p-8 rounded-2xl bg-[#12161F] border border-white/[0.07] text-center space-y-3">
                  <p className="text-sm text-slate-300">{browseError}</p>
                  <button
                    type="button"
                    onClick={() => setBrowsePage(1)}
                    className="px-4 py-2 rounded-lg bg-[#0EA5E9] text-white text-xs font-semibold"
                  >
                    Retry
                  </button>
                </div>
              ) : browseData && browseData.channels.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {browseData.channels.map((ch) => (
                      <ChannelCard
                        key={ch.slug}
                        channel={ch}
                        isActive={selectedSlug === ch.slug}
                        isFavorite={favoriteSlugs.has(ch.slug)}
                        onSelect={tuneChannel}
                        onToggleFavorite={toggleFavorite}
                      />
                    ))}
                  </div>

                  {/* Bottom Pagination */}
                  <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      Showing {browseData.channels.length} channels on page {browsePage}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={browsePage <= 1}
                        onClick={() => {
                          setBrowsePage((p) => Math.max(1, p - 1));
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="px-4 py-2 rounded-lg bg-[#12161F] border border-white/[0.08] text-xs font-medium text-slate-200 disabled:opacity-40 hover:bg-[#181E2C]"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={!browseData.hasNext}
                        onClick={() => {
                          setBrowsePage((p) => p + 1);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="px-4 py-2 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] text-xs font-semibold text-white disabled:opacity-40"
                      >
                        Next Page
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-10 rounded-2xl bg-[#12161F] border border-white/[0.07] text-center">
                  <p className="text-sm text-slate-400">
                    No channels found for this selection.
                  </p>
                </div>
              )}
            </section>
          )}

          {/* Footer */}
          <footer className="mt-12 pt-6 pb-4 border-t border-white/[0.07] space-y-3 text-xs text-slate-400">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold text-slate-200">ssegu tv</span>
                <span aria-hidden="true">·</span>
                <a
                  href="mailto:admin@ssegu.com"
                  className="text-slate-300 hover:text-[#38BDF8] transition-colors"
                >
                  admin@ssegu.com
                </a>
              </div>

              <nav aria-label="Footer links" className="flex flex-wrap items-center gap-y-1 text-slate-300">
                <button
                  type="button"
                  onClick={() => navigateTo('takedown')}
                  className={`hover:text-[#38BDF8] transition-colors ${
                    nav === 'takedown' ? 'text-[#38BDF8] font-medium' : ''
                  }`}
                >
                  Takedown
                </button>
                <span className="mr-2 text-slate-500">,</span>
                <button
                  type="button"
                  onClick={() => navigateTo('contact')}
                  className={`hover:text-[#38BDF8] transition-colors ${
                    nav === 'contact' ? 'text-[#38BDF8] font-medium' : ''
                  }`}
                >
                  Contact
                </button>
                <span className="mx-2 text-slate-600" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => navigateTo('privacy')}
                  className={`hover:text-[#38BDF8] transition-colors ${
                    nav === 'privacy' ? 'text-[#38BDF8] font-medium' : ''
                  }`}
                >
                  Privacy
                </button>
                <span className="mx-2 text-slate-600" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => navigateTo('disclosure')}
                  className={`hover:text-[#38BDF8] transition-colors ${
                    nav === 'disclosure' ? 'text-[#38BDF8] font-medium' : ''
                  }`}
                >
                  Disclosure
                </button>
                <span className="mx-2 text-slate-600" aria-hidden="true">
                  |
                </span>
                <button
                  type="button"
                  onClick={() => navigateTo('terms')}
                  className={`hover:text-[#38BDF8] transition-colors ${
                    nav === 'terms' ? 'text-[#38BDF8] font-medium' : ''
                  }`}
                >
                  Terms
                </button>
              </nav>
            </div>

            <p className="text-[11px] leading-relaxed text-slate-500">
              ssegu tv is a directory of publicly available live TV streams. It does not host,
              store, upload, or own any of the content, and is not affiliated with, endorsed by, or
              sponsored by the channels shown. Channel names, trademarks and broadcasts remain the
              property of their respective owners; channels are shown with a generic symbol for
              their genre, not the broadcaster&apos;s logo. Every stream is served by an independent
              third-party source that ssegu tv does not control. Copyright holders should raise any
              concern with the originating source that hosts the stream; you may also request removal
              from our index through the{' '}
              <button
                type="button"
                onClick={() => navigateTo('takedown')}
                className="text-slate-300 hover:text-[#38BDF8] underline underline-offset-2 transition-colors"
              >
                Takedown page
              </button>
              .
            </p>
          </footer>
        </main>
      </div>
      <OfflineIndicator />
    </div>
  );
}
