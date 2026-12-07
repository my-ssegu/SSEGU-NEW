import React, { useState } from 'react';
import { Bookmark, Clock, Compass, ExternalLink, Film, Gamepad2, Globe, Menu, Search, Tv, X } from 'lucide-react';
import { usePlayer } from '../context/PlayerContext.tsx';
import { InstallAppButton } from './InstallAppButton.tsx';

interface HeaderProps {
  currentPath: string;
  navigate: (to: string) => void;
  onTuneLive: () => void;
  globalSearch: string;
  onGlobalSearch: (q: string) => void;
}

const EXTERNAL_MENU_LINKS = [
  { label: 'Live TV', href: 'https://ssegu.com/tv/', icon: Tv },
  { label: 'Firimu', href: 'https://ssegu.com/firimu/', icon: Film },
  { label: 'Games', href: 'https://ssegu.com/games/', icon: Gamepad2 },
];

export function Header({ currentPath, navigate, onTuneLive, globalSearch, onGlobalSearch }: HeaderProps) {
  const { currentStation, status } = usePlayer();
  const [localInput, setLocalInput] = useState(globalSearch);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLiveNow = currentStation && (status === 'playing' || status === 'connecting');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGlobalSearch(localInput);
    if (currentPath !== '/') {
      navigate('/');
    }
  };

  const handleMobileNav = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#0a0b0e]/95 backdrop-blur-md border-b border-[#202430]">
      <div className="px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-4 sm:gap-8">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden w-10 h-10 -ml-2 rounded-lg text-zinc-300 hover:text-white hover:bg-[#151821] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <a
            href="/radio/"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              navigate('/');
            }}
            className="lg:hidden font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Ssegu
          </a>

          <form onSubmit={handleSubmit} className="relative flex-1 max-w-md hidden sm:block">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={localInput}
              onChange={(e) => {
                setLocalInput(e.target.value);
                onGlobalSearch(e.target.value);
              }}
              placeholder="Search stations, FM frequencies, or countries..."
              aria-label="Search stations globally"
              className="w-full h-10 pl-10 pr-4 bg-[#13151b] border border-[#242834] rounded-lg text-sm text-white placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none transition-colors"
            />
          </form>
        </div>

        <nav aria-label="Ssegu Network" className="hidden md:flex items-center gap-6 shrink-0">
          {EXTERNAL_MENU_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-zinc-300 hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <InstallAppButton />
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              if (currentStation) {
                navigate(`/station/${currentStation.countryCode.toLowerCase()}/${currentStation.slug}`);
              } else {
                onTuneLive();
              }
            }}
            className="px-4 py-2 text-xs font-semibold text-zinc-950 bg-emerald-500 hover:bg-emerald-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isLiveNow ? 'Now Playing' : 'Tune Live'}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#202430] bg-[#0f1116] px-4 py-4 space-y-5">
          <div className="space-y-1">
            <div className="px-2 pb-1 text-xs font-medium text-zinc-500">Radio</div>
            <button
              type="button"
              onClick={() => handleMobileNav('/')}
              className="w-full h-11 px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-zinc-200 hover:bg-[#171a23] cursor-pointer"
            >
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>Discover</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileNav('/countries')}
              className="w-full h-11 px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-zinc-200 hover:bg-[#171a23] cursor-pointer"
            >
              <Globe className="w-4 h-4 text-emerald-400" />
              <span>Countries</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileNav('/saved')}
              className="w-full h-11 px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-zinc-200 hover:bg-[#171a23] cursor-pointer"
            >
              <Bookmark className="w-4 h-4 text-emerald-400" />
              <span>Saved</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileNav('/recent')}
              className="w-full h-11 px-3 rounded-lg flex items-center gap-3 text-sm font-medium text-zinc-200 hover:bg-[#171a23] cursor-pointer"
            >
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>Recent</span>
            </button>
          </div>

          <div className="pt-3 border-t border-[#202430] space-y-1">
            <div className="px-2 pb-1 text-xs font-medium text-zinc-500">More on Ssegu</div>
            {EXTERNAL_MENU_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full h-11 px-3 rounded-lg flex items-center justify-between text-sm font-medium text-zinc-200 hover:bg-[#171a23]"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-emerald-400" />
                    <span>{item.label}</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
                </a>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
