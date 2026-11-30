import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdBannerProps {
  slotKey?: string;
}

export function AdBanner({ slotKey = 'default' }: AdBannerProps) {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    const el = insRef.current;
    if (!el || pushedRef.current) return;
    // Only push once per mounted <ins> element
    if (el.getAttribute('data-adsbygoogle-status')) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore ad blocker or preview sandbox rejections
    }
  }, [slotKey]);

  return (
    <aside
      aria-label="Advertisement"
      className="rounded-xl bg-[#10141D] border border-white/[0.07] px-4 py-3"
    >
      <p className="text-[11px] font-medium text-slate-500 text-center mb-2">
        Advertisement
      </p>
      <div className="min-h-[90px] w-full flex items-center justify-center overflow-hidden">
        <ins
          ref={insRef}
          className="adsbygoogle"
          style={{ display: 'block', width: '100%' }}
          data-ad-client="ca-pub-7777536386845474"
          data-ad-slot="9970802556"
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
