export function countryCodeToFlag(code: string | undefined): string {
  if (!code || code.length !== 2) return '';
  const upper = code.toUpperCase();
  const normalized = upper === 'UK' ? 'GB' : upper;
  if (!/^[A-Z]{2}$/.test(normalized)) return '';
  const codePoints = [...normalized].map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

const REGION_DISPLAY =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames !== 'undefined'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null;

export function countryCodeToName(code: string | undefined): string {
  if (!code) return 'International';
  const upper = code.toUpperCase();
  if (upper === 'UK') return 'United Kingdom';
  if (upper === 'INT' || upper === 'WW') return 'International';
  if (REGION_DISPLAY && /^[A-Z]{2}$/.test(upper)) {
    try {
      return REGION_DISPLAY.of(upper) || upper;
    } catch {
      return upper;
    }
  }
  return upper;
}

const MARK_PALETTES = [
  { bg: 'rgba(14, 165, 233, 0.14)', border: 'rgba(56, 189, 248, 0.25)', ink: '#38BDF8' },
  { bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(52, 211, 153, 0.25)', ink: '#34D399' },
  { bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(251, 191, 36, 0.25)', ink: '#FBBF24' },
  { bg: 'rgba(244, 63, 94, 0.14)', border: 'rgba(251, 113, 133, 0.25)', ink: '#FB7185' },
  { bg: 'rgba(99, 102, 241, 0.15)', border: 'rgba(129, 140, 248, 0.25)', ink: '#818CF8' },
  { bg: 'rgba(20, 184, 166, 0.14)', border: 'rgba(45, 212, 191, 0.25)', ink: '#2DD4BF' },
];

export function getMarkPalette(slug: string) {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) | 0;
  }
  const index = Math.abs(hash) % MARK_PALETTES.length;
  return MARK_PALETTES[index];
}

export function getChannelMonogram(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'TV';
  if (words.length === 1) {
    return words[0].slice(0, 3).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}
