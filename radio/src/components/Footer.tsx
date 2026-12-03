import React from 'react';

interface FooterProps {
  navigate: (to: string) => void;
}

export function Footer({ navigate }: FooterProps) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="border-t border-[#202430] bg-[#0c0e12] mt-16 pb-20 lg:pb-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <span className="font-display text-lg font-bold text-white">Ssegu</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
            <a href="/radio/country/UG" onClick={(e) => handleLink(e, '/country/UG')} className="hover:text-white transition-colors whitespace-nowrap">
              Uganda
            </a>
            <a href="/radio/country/KE" onClick={(e) => handleLink(e, '/country/KE')} className="hover:text-white transition-colors whitespace-nowrap">
              Kenya
            </a>
            <a href="/radio/country/TZ" onClick={(e) => handleLink(e, '/country/TZ')} className="hover:text-white transition-colors whitespace-nowrap">
              Tanzania
            </a>
            <a href="/radio/country/RW" onClick={(e) => handleLink(e, '/country/RW')} className="hover:text-white transition-colors whitespace-nowrap">
              Rwanda
            </a>
            <a href="/radio/countries" onClick={(e) => handleLink(e, '/countries')} className="hover:text-white transition-colors whitespace-nowrap">
              All Countries
            </a>
            <a href="https://ssegu.com/tv/" target="_blank" rel="noopener noreferrer" className="hover:text-emerald-400 transition-colors whitespace-nowrap">
              Live TV
            </a>
            <a href="https://ssegu.com/firimu/" target="_blank" rel="noopener noreferrer" className="hover:text-emerald-400 transition-colors whitespace-nowrap">
              Firimu
            </a>
            <a href="https://ssegu.com/games/" target="_blank" rel="noopener noreferrer" className="hover:text-emerald-400 transition-colors whitespace-nowrap">
              Games
            </a>
          </div>
        </div>

        <div className="pt-6 border-t border-[#1b1f29] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
            <a
              href="https://ssegu.com/about/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400 transition-colors whitespace-nowrap"
            >
              About
            </a>
            <a
              href="https://ssegu.com/contact/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400 transition-colors whitespace-nowrap"
            >
              Contact
            </a>
            <a
              href="/radio/privacy-policy"
              onClick={(e) => handleLink(e, '/privacy-policy')}
              className="hover:text-emerald-400 transition-colors whitespace-nowrap"
            >
              Privacy Policy
            </a>
            <a
              href="/radio/terms-and-conditions"
              onClick={(e) => handleLink(e, '/terms-and-conditions')}
              className="hover:text-emerald-400 transition-colors whitespace-nowrap"
            >
              Terms &amp; Conditions
            </a>
            <a
              href="/radio/affiliate-disclosure"
              onClick={(e) => handleLink(e, '/affiliate-disclosure')}
              className="hover:text-emerald-400 transition-colors whitespace-nowrap"
            >
              Affiliate Disclosure
            </a>
          </div>

          <p className="text-xs text-zinc-600 tabular-nums">
            © {new Date().getFullYear()} Ssegu
          </p>
        </div>
      </div>
    </footer>
  );
}
