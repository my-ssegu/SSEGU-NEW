import React from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';

export type LegalPageKind = 'privacy' | 'terms' | 'affiliate';

interface LegalPageViewProps {
  kind: LegalPageKind;
  navigate: (to: string) => void;
}

export function LegalPageView({ kind, navigate }: LegalPageViewProps) {
  const navTabs: Array<{ id: LegalPageKind; label: string; path: string }> = [
    { id: 'privacy', label: 'Privacy Policy', path: '/privacy-policy' },
    { id: 'terms', label: 'Terms & Conditions', path: '/terms-and-conditions' },
    { id: 'affiliate', label: 'Affiliate Disclosure', path: '/affiliate-disclosure' },
  ];

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Discover</span>
        </button>

        <div className="flex items-center gap-1.5 bg-[#13151b] border border-[#222633] p-1 rounded-lg overflow-x-auto max-w-full">
          {navTabs.map((tab) => {
            const active = tab.id === kind;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.path)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-zinc-950 font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <article className="bg-[#13151b] border border-[#222633] rounded-2xl p-6 sm:p-10 space-y-8">
        {kind === 'affiliate' && (
          <>
            <header className="border-b border-[#202430] pb-6">
              <p className="text-xs font-mono text-emerald-400 tracking-wide">
                Transparency & Disclosures
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2">
                Affiliate Disclosure
              </h1>
              <p className="text-xs font-mono text-zinc-500 mt-3">
                Effective Date: December 2026 · Ssegu
              </p>
            </header>

            <section className="space-y-4">
              <h2 className="font-display text-xl sm:text-2xl font-semibold text-white">
                Sponsored Placements & Ad Revenue
              </h2>
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                Display advertisements shown across the site (including Google AdSense units) and select outbound links to partner apps, tools, or sponsored opportunities may generate a commission or advertising revenue at zero extra cost to you.
              </p>
            </section>

            <section className="space-y-3 pt-4 border-t border-[#202430]">
              <h2 className="font-display text-lg font-semibold text-white">
                Editorial Independence
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Radio stations on Ssegu are organized by country, city, and live availability to help listeners discover independent and public broadcasts cleanly. Advertising or affiliate partnerships never alter station metadata, broadcast streams, or your access to live radio playback.
              </p>
            </section>

            <section className="space-y-3 pt-4 border-t border-[#202430]">
              <h2 className="font-display text-lg font-semibold text-white">
                Questions & Partnership Inquiries
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                For questions regarding sponsored placements, advertising, or affiliate relationships, reach us through our official{' '}
                <a
                  href="https://ssegu.com/contact/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:underline inline-flex items-center gap-1"
                >
                  <span>Contact page</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                .
              </p>
            </section>
          </>
        )}

        {kind === 'privacy' && (
          <>
            <header className="border-b border-[#202430] pb-6">
              <p className="text-xs font-mono text-emerald-400 tracking-wide">
                Legal & Data Practices
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2">
                Privacy Policy
              </h1>
              <p className="text-xs font-mono text-zinc-500 mt-3">
                Last Updated: December 2026 · Ssegu
              </p>
            </header>

            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-white">
                1. Information Stored in Your Browser
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Ssegu stores your bookmarked stations and recently played history locally in your browser via localStorage so your personal dial persists between visits. We do not require account registration or store personal listening profiles on our servers.
              </p>
            </section>

            <section className="space-y-3 pt-4 border-t border-[#202430]">
              <h2 className="font-display text-lg font-semibold text-white">
                2. Live Audio Streams & Third-Party Broadcasters
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                When you play a station, audio is streamed from the broadcaster&apos;s public stream URL or relayed through our media stream proxy for browser compatibility. Third-party broadcasters and external station websites operate independently and follow their own privacy policies.
              </p>
            </section>

            <section className="space-y-3 pt-4 border-t border-[#202430]">
              <h2 className="font-display text-lg font-semibold text-white">
                3. Advertising & Cookies
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Ssegu may display advertisements from advertising partners such as Google AdSense, which may use cookies or similar technologies to deliver relevant ads and measure performance in accordance with applicable privacy regulations.
              </p>
            </section>

            <section className="space-y-3 pt-4 border-t border-[#202430]">
              <h2 className="font-display text-lg font-semibold text-white">
                4. Contact Us
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                If you have questions about this Privacy Policy, please visit{' '}
                <a
                  href="https://ssegu.com/contact/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:underline inline-flex items-center gap-1"
                >
                  <span>ssegu.com/contact</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                .
              </p>
            </section>
          </>
        )}

        {kind === 'terms' && (
          <>
            <header className="border-b border-[#202430] pb-6">
              <p className="text-xs font-mono text-emerald-400 tracking-wide">
                Service Guidelines
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2">
                Terms & Conditions
              </h1>
              <p className="text-xs font-mono text-zinc-500 mt-3">
                Last Updated: December 2026 · Ssegu
              </p>
            </header>

            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-white">
                1. Use of the Directory
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Ssegu provides an open online radio directory organized by country and station page for personal, non-commercial listening. By using Ssegu, you agree to use the service responsibly and in compliance with applicable laws.
              </p>
            </section>

            <section className="space-y-3 pt-4 border-t border-[#202430]">
              <h2 className="font-display text-lg font-semibold text-white">
                2. Third-Party Broadcast Content
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                All radio broadcasts, trademarks, station names, and audio programming belong to their respective broadcasters and rights holders. Ssegu does not own or control third-party broadcast content and is not responsible for stream uptime or program schedules.
              </p>
            </section>

            <section className="space-y-3 pt-4 border-t border-[#202430]">
              <h2 className="font-display text-lg font-semibold text-white">
                3. External Links & Disclosures
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Station pages and partner placements may link to external websites. Review our{' '}
                <button
                  type="button"
                  onClick={() => navigate('/affiliate-disclosure')}
                  className="text-emerald-400 hover:underline cursor-pointer"
                >
                  Affiliate Disclosure
                </button>{' '}
                for details on sponsored placements and advertising revenue.
              </p>
            </section>

            <section className="space-y-3 pt-4 border-t border-[#202430]">
              <h2 className="font-display text-lg font-semibold text-white">
                4. Station Removal & Support
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Broadcasters who wish to update stream URLs, metadata, or request listing changes can reach our team at{' '}
                <a
                  href="https://ssegu.com/contact/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:underline inline-flex items-center gap-1"
                >
                  <span>ssegu.com/contact</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                .
              </p>
            </section>
          </>
        )}
      </article>
    </main>
  );
}
