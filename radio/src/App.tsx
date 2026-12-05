import React, { useCallback, useEffect, useState } from 'react';
import { PlayerProvider, usePlayer } from './context/PlayerContext.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { MiniPlayer } from './components/MiniPlayer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { CountriesView } from './components/CountriesView.tsx';
import { CountryPageView } from './components/CountryPageView.tsx';
import { StationPageView } from './components/StationPageView.tsx';
import { SavedView } from './components/SavedView.tsx';
import { RecentView } from './components/RecentView.tsx';
import { LegalPageView } from './components/LegalPageView.tsx';
import type { CountrySummary, RadioStation } from './types.ts';


function TopAd() {
  useEffect(() => {
    const scriptUrl = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7777536386845474';
    if (!document.querySelector(`script[src="${scriptUrl}"]`)) {
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = scriptUrl;
      document.head.appendChild(script);
    }

    try {
      const adsWindow = window as Window & { adsbygoogle?: unknown[] };
      adsWindow.adsbygoogle = adsWindow.adsbygoogle || [];
      adsWindow.adsbygoogle.push({});
    } catch (error) {
      console.error('AdSense ad could not be initialized', error);
    }
  }, []);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4" aria-label="Advertisement">
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client="ca-pub-7777536386845474"
        data-ad-slot="9970802556"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}

function SseguApp() {
  const { playStation } = usePlayer();
  const [path, setPath] = useState<string>(() => window.location.pathname.replace(/^\/radio/, '') || '/');
  const [countries, setCountries] = useState<CountrySummary[]>([]);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [initialUgandaStations, setInitialUgandaStations] = useState<RadioStation[]>([]);
  const [loadingInitialStations, setLoadingInitialStations] = useState(true);
  const [globalSearch, setGlobalSearch] = useState('');

  const navigate = useCallback((to: string) => {
    const normalized = to.startsWith('/') ? to : `/${to}`;
    const target = normalized === '/' ? '/radio/' : `/radio${normalized}`;
    if (target !== window.location.pathname) {
      window.history.pushState({}, '', target);
    }
    setPath(normalized);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPath(window.location.pathname.replace(/^\/radio/, '') || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    fetch('/radio/api/countries')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.countries)) {
          setCountries(data.countries);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingCountries(false));

    fetch('/radio/api/stations?country=UG')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.stations)) {
          setInitialUgandaStations(data.stations);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingInitialStations(false));
  }, []);

  useEffect(() => {
    if (path === '/') {
      document.title = 'Ssegu — Live Radio Stations by Country';
    } else if (path === '/countries') {
      document.title = 'All Countries — Ssegu';
    } else if (path === '/saved') {
      document.title = 'Saved Stations — Ssegu';
    } else if (path === '/recent') {
      document.title = 'Recently Played — Ssegu';
    } else if (path === '/privacy-policy') {
      document.title = 'Privacy Policy — Ssegu';
    } else if (path === '/terms-and-conditions') {
      document.title = 'Terms & Conditions — Ssegu';
    } else if (path === '/affiliate-disclosure') {
      document.title = 'Affiliate Disclosure — Ssegu';
    } else if (path.startsWith('/country/')) {
      const code = path.replace('/country/', '').split('/')[0].toUpperCase();
      const match = countries.find((c) => c.code === code);
      document.title = `${match ? match.name : code} Radio Stations — Ssegu`;
    }
  }, [path, countries]);

  const handleTuneLive = () => {
    if (initialUgandaStations.length > 0) {
      const featured = initialUgandaStations[0];
      playStation(featured);
      navigate(`/station/${featured.countryCode.toLowerCase()}/${featured.slug}`);
    } else {
      navigate('/country/UG');
    }
  };

  const renderRoute = () => {
    const cleanPath = path.replace(/\/+$/, '') || '/';

    if (cleanPath === '/') {
      return (
        <HomeView
          navigate={navigate}
          countries={countries}
          initialStations={initialUgandaStations}
          loadingInitial={loadingInitialStations}
          globalSearch={globalSearch}
          onGlobalSearch={setGlobalSearch}
        />
      );
    }

    if (cleanPath === '/countries') {
      return (
        <CountriesView
          countries={countries}
          loading={loadingCountries}
          navigate={navigate}
        />
      );
    }

    if (cleanPath === '/saved') {
      return <SavedView navigate={navigate} />;
    }

    if (cleanPath === '/recent') {
      return <RecentView navigate={navigate} />;
    }

    if (cleanPath === '/privacy-policy') {
      return <LegalPageView kind="privacy" navigate={navigate} />;
    }

    if (cleanPath === '/terms-and-conditions') {
      return <LegalPageView kind="terms" navigate={navigate} />;
    }

    if (cleanPath === '/affiliate-disclosure') {
      return <LegalPageView kind="affiliate" navigate={navigate} />;
    }

    const countryMatch = cleanPath.match(/^\/country\/([^/]+)$/i);
    if (countryMatch) {
      return (
        <CountryPageView
          countryCode={decodeURIComponent(countryMatch[1])}
          countries={countries}
          navigate={navigate}
        />
      );
    }

    const stationCountryMatch = cleanPath.match(/^\/station\/([^/]+)\/([^/]+)$/i);
    if (stationCountryMatch) {
      return (
        <StationPageView
          countryHint={decodeURIComponent(stationCountryMatch[1])}
          stationKey={decodeURIComponent(stationCountryMatch[2])}
          navigate={navigate}
        />
      );
    }

    const stationDirectMatch = cleanPath.match(/^\/station\/([^/]+)$/i);
    if (stationDirectMatch) {
      return (
        <StationPageView
          stationKey={decodeURIComponent(stationDirectMatch[1])}
          navigate={navigate}
        />
      );
    }

    return (
      <HomeView
        navigate={navigate}
        countries={countries}
        initialStations={initialUgandaStations}
        loadingInitial={loadingInitialStations}
        globalSearch={globalSearch}
        onGlobalSearch={setGlobalSearch}
      />
    );
  };

  return (
    <div className="min-h-screen flex bg-[#0a0b0e] text-zinc-100">
      <Sidebar currentPath={path} navigate={navigate} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          currentPath={path}
          navigate={navigate}
          onTuneLive={handleTuneLive}
          globalSearch={globalSearch}
          onGlobalSearch={setGlobalSearch}
        />
        <TopAd />
        <div className="flex-1">{renderRoute()}</div>
        <Footer navigate={navigate} />
      </div>
      <MiniPlayer currentPath={path} navigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <PlayerProvider>
      <SseguApp />
    </PlayerProvider>
  );
}
