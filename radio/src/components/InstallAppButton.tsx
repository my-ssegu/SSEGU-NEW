import React, { useEffect, useState } from 'react';
import { Download, Monitor, Share, Smartphone, X } from 'lucide-react';
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}
export function InstallAppButton() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  useEffect(() => {
    const standalone = () => window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone());
    const ua = navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
    setIsAndroid(/android/.test(ua));
    const onBeforeInstall = (event: Event) => { event.preventDefault(); setPromptEvent(event as BeforeInstallPromptEvent); };
    const onInstalled = () => { setInstalled(true); setPromptEvent(null); setShowGuide(false); };
    const media = window.matchMedia('(display-mode: standalone)');
    const onDisplayChange = () => setInstalled(standalone());
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    media.addEventListener?.('change', onDisplayChange);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      media.removeEventListener?.('change', onDisplayChange);
    };
  }, []);
  const handleInstall = async () => {
    if (installed || !promptEvent) { setShowGuide(true); return; }
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === 'accepted') { setInstalled(true); setPromptEvent(null); }
  };
  return <>
    <button type="button" onClick={handleInstall} aria-label="Install Ssegu Radio app"
      className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:px-4 sm:text-sm">
      <Download className="h-4 w-4 shrink-0" aria-hidden="true" /><span>Install App</span>
    </button>
    {showGuide && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="radio-install-title">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121820] p-6 text-zinc-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4"><div>
          <h2 id="radio-install-title" className="text-xl font-bold text-white">{installed ? "Ssegu Radio is installed" : "Install Ssegu Radio"}</h2>
          <p className="mt-1 text-sm text-zinc-400">{installed ? "You are already using the installed Radio app." : "Add Radio to your device for quick access and an app-like listening experience."}</p>
        </div><button type="button" onClick={() => setShowGuide(false)} aria-label="Close install instructions" className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"><X className="h-5 w-5" /></button></div>
        <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-zinc-300">
          {isIOS ? <><div className="mb-2 flex items-center gap-2 font-semibold text-white"><Share className="h-4 w-4 text-emerald-400" /> iPhone &amp; iPad (Safari)</div><ol className="list-inside list-decimal space-y-1.5"><li>Tap Safari's <strong className="text-white">Share</strong> button.</li><li>Choose <strong className="text-white">Add to Home Screen</strong>.</li><li>Tap <strong className="text-white">Add</strong>.</li></ol></> :
          isAndroid ? <><div className="mb-2 flex items-center gap-2 font-semibold text-white"><Smartphone className="h-4 w-4 text-emerald-400" /> Android (Chrome / Edge)</div><ol className="list-inside list-decimal space-y-1.5"><li>Open the browser menu (⋮).</li><li>Tap <strong className="text-white">Install app</strong> or <strong className="text-white">Add to Home screen</strong>.</li><li>Confirm to install Ssegu Radio.</li></ol></> :
          <><div className="mb-2 flex items-center gap-2 font-semibold text-white"><Monitor className="h-4 w-4 text-emerald-400" /> Desktop browsers</div><p>Use the install icon in Chrome or Edge's address bar, or open the browser menu and choose <strong className="text-white">Install Ssegu Radio</strong>.</p></>}
        </div>
        <button type="button" onClick={() => setShowGuide(false)} className="mt-5 min-h-11 w-full rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/15">Got it</button>
      </div>
    </div>}
  </>;
}
