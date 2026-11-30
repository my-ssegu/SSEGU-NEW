import { ArrowLeft, CheckCircle2, Mail, Send, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import type { ActiveNav } from '../types';

const API_BASE = import.meta.env.DEV ? '/api' : '/api/tv';

export type LegalSection = 'takedown' | 'contact' | 'privacy' | 'disclosure' | 'terms';

interface LegalPageProps {
  section: LegalSection;
  onNavigate: (nextNav: ActiveNav) => void;
}

export function LegalPage({ section, onNavigate }: LegalPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [channelTarget, setChannelTarget] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent, type: 'takedown' | 'contact') => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`${API_BASE}/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          name: name.trim(),
          email: email.trim(),
          channel: channelTarget.trim(),
          message: message.trim(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; referenceId?: string; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not submit your request.');
      }
      setSubmittedRef(data.referenceId || 'REQ-SUBMITTED');
      setName('');
      setEmail('');
      setChannelTarget('');
      setMessage('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to send request right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] pb-4">
        <button
          type="button"
          onClick={() => onNavigate('live')}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-[#38BDF8] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Live TV
        </button>

        <nav aria-label="Legal sections" className="flex flex-wrap items-center gap-3 text-xs">
          {(
            [
              { id: 'takedown', label: 'Takedown' },
              { id: 'contact', label: 'Contact' },
              { id: 'privacy', label: 'Privacy' },
              { id: 'disclosure', label: 'Disclosure' },
              { id: 'terms', label: 'Terms' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSubmittedRef(null);
                setSubmitError(null);
                onNavigate(item.id);
              }}
              className={`transition-colors ${
                section === item.id
                  ? 'text-[#38BDF8] font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      {section === 'takedown' && (
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-[#38BDF8]" />
              <h1 className="text-2xl font-bold text-white">Index Takedown Request</h1>
            </div>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Ssegu TV operates solely as an automated directory of publicly accessible live stream
              links served by independent third-party broadcasters and CDNs. We do not host, store,
              upload, or re-transmit video files.
            </p>
            <p className="mt-2 text-sm text-slate-400 leading-relaxed">
              If you are a copyright owner or authorized representative and wish to remove a channel
              listing from the Ssegu TV directory, submit this form or email{' '}
              <a
                href="mailto:admin@ssegu.com"
                className="text-[#38BDF8] hover:underline font-medium"
              >
                admin@ssegu.com
              </a>{' '}
              with the channel name and proof of authorization.
            </p>
          </div>

          {submittedRef ? (
            <div className="p-6 rounded-2xl bg-[#12161F] border border-emerald-500/30 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                <span>Takedown Request Recorded</span>
              </div>
              <p className="text-xs text-slate-300">
                Reference ID: <span className="font-mono text-white">{submittedRef}</span>. For
                urgent correspondence, reply referencing this ID to{' '}
                <a href="mailto:admin@ssegu.com" className="text-[#38BDF8] hover:underline">
                  admin@ssegu.com
                </a>
                .
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => handleSubmit(e, 'takedown')}
              className="p-6 rounded-2xl bg-[#12161F] border border-white/[0.08] space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">
                    Rights Holder / Representative Name
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name or organization"
                    className="w-full h-10 px-3 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Official Email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="legal@broadcaster.example"
                    className="w-full h-10 px-3 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                  />
                </label>
              </div>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Channel Name or Ssegu TV URL to Remove
                </span>
                <input
                  type="text"
                  required
                  value={channelTarget}
                  onChange={(e) => setChannelTarget(e.target.value)}
                  placeholder="e.g. Channel Name or /watch/channel-slug"
                  className="w-full h-10 px-3 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Authorization & Removal Details
                </span>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Include ownership statement, territory details, or verification links..."
                  className="w-full p-3 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                />
              </label>
              {submitError && <p className="text-xs text-rose-400">{submitError}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] disabled:opacity-50 text-xs font-semibold text-white transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Submitting...' : 'Submit Takedown Request'}
              </button>
            </form>
          )}
        </div>
      )}

      {section === 'contact' && (
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-5 h-5 text-[#38BDF8]" />
              <h1 className="text-2xl font-bold text-white">Contact Ssegu TV</h1>
            </div>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Reach our directory team directly at{' '}
              <a
                href="mailto:admin@ssegu.com"
                className="text-[#38BDF8] hover:underline font-medium"
              >
                admin@ssegu.com
              </a>{' '}
              or send a message below to report a broken stream, suggest a public broadcast, or ask
              a general question.
            </p>
          </div>

          {submittedRef ? (
            <div className="p-6 rounded-2xl bg-[#12161F] border border-emerald-500/30 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                <span>Message Received</span>
              </div>
              <p className="text-xs text-slate-300">
                Reference ID: <span className="font-mono text-white">{submittedRef}</span>. You can
                also email us directly at{' '}
                <a href="mailto:admin@ssegu.com" className="text-[#38BDF8] hover:underline">
                  admin@ssegu.com
                </a>
                .
              </p>
            </div>
          ) : (
            <form
              onSubmit={(e) => handleSubmit(e, 'contact')}
              className="p-6 rounded-2xl bg-[#12161F] border border-white/[0.08] space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Your Name</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full h-10 px-3 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-300">Email Address</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                  />
                </label>
              </div>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">
                  Channel / Topic (Optional)
                </span>
                <input
                  type="text"
                  value={channelTarget}
                  onChange={(e) => setChannelTarget(e.target.value)}
                  placeholder="Channel suggestion or general inquiry"
                  className="w-full h-10 px-3 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-300">Message</span>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full p-3 rounded-lg bg-[#0B0E14] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#38BDF8]"
                />
              </label>
              {submitError && <p className="text-xs text-rose-400">{submitError}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0EA5E9] hover:bg-[#0284C7] disabled:opacity-50 text-xs font-semibold text-white transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      )}

      {section === 'privacy' && (
        <article className="space-y-4 text-sm text-slate-300 leading-relaxed">
          <h1 className="text-2xl font-bold text-white">Privacy Policy</h1>
          <p>
            Ssegu TV respects your privacy and does not require account registration to browse or
            watch publicly available television directories.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Local Browser Storage</h2>
          <p className="text-slate-400">
            Your saved Favorites and Recently Watched channel history are stored locally in your
            browser via <code className="font-mono text-slate-200">localStorage</code> and never
            require personal login credentials. You can clear this data at any time from your
            browser settings.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Third-Party Streams & Ads</h2>
          <p className="text-slate-400">
            When you play a live channel, your browser connects to the third-party broadcaster stream
            provider. Ssegu TV also uses Google AdSense to display advertisements; Google and its
            partners may use cookies or device identifiers to serve and measure ads in accordance
            with Google&apos;s privacy policies.
          </p>
          <p className="text-slate-400">
            For privacy questions, contact{' '}
            <a href="mailto:admin@ssegu.com" className="text-[#38BDF8] hover:underline">
              admin@ssegu.com
            </a>
            .
          </p>
        </article>
      )}

      {section === 'disclosure' && (
        <article className="space-y-4 text-sm text-slate-300 leading-relaxed">
          <h1 className="text-2xl font-bold text-white">Disclosure</h1>
          <p>
            Ssegu TV is an independent directory indexing publicly available live television stream
            URLs across the open web.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Non-Affiliation</h2>
          <p className="text-slate-400">
            Ssegu TV does not host, store, upload, or own any broadcast video content, and is not
            affiliated with, endorsed by, or sponsored by any television network listed in the
            directory. Channels are represented with generic genre symbols rather than broadcaster
            logos.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Advertising Disclosure</h2>
          <p className="text-slate-400">
            Pages on Ssegu TV may display clearly labeled &ldquo;Advertisement&rdquo; placements
            served via Google AdSense to support ongoing directory maintenance and hosting costs.
          </p>
        </article>
      )}

      {section === 'terms' && (
        <article className="space-y-4 text-sm text-slate-300 leading-relaxed">
          <h1 className="text-2xl font-bold text-white">Terms of Service</h1>
          <p>
            By accessing Ssegu TV, you acknowledge that Ssegu TV acts solely as a discovery
            directory linking to third-party live streams.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Stream Availability</h2>
          <p className="text-slate-400">
            All streams are operated by independent third-party sources outside our control.
            Availability, video quality, and regional access restrictions are determined entirely by
            the originating broadcaster or CDN.
          </p>
          <h2 className="text-base font-semibold text-white pt-2">Rights & Takedowns</h2>
          <p className="text-slate-400">
            Trademarks, channel names, and broadcasts remain the sole property of their respective
            owners. Authorized rights holders may request removal of any listing from our index via
            the{' '}
            <button
              type="button"
              onClick={() => onNavigate('takedown')}
              className="text-[#38BDF8] hover:underline"
            >
              Takedown page
            </button>{' '}
            or by emailing{' '}
            <a href="mailto:admin@ssegu.com" className="text-[#38BDF8] hover:underline">
              admin@ssegu.com
            </a>
            .
          </p>
        </article>
      )}
    </section>
  );
}
