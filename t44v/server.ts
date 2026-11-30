import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  browseCatalog,
  getChannelDetail,
  getDirectories,
  getHomeFeed,
  getSurpriseChannel,
  searchChannels,
} from './server/catalog.ts';
import { generateSitemap } from './scripts/generate-sitemap.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

function isBlockedHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '0.0.0.0' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower.includes('tvivu')
  ) {
    return true;
  }

  const ipType = net.isIP(lower);
  if (ipType === 4) {
    const parts = lower.split('.').map(Number);
    if (parts[0] === 127 || parts[0] === 10 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
  } else if (ipType === 6) {
    if (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fe80:') ||
      lower.startsWith('fc') ||
      lower.startsWith('fd')
    ) {
      return true;
    }
  }
  return false;
}

function validateProxyUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (isBlockedHost(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function rewritePlaylistLines(playlist: string, baseUrl: URL): string {
  return playlist
    .split('\n')
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        // Rewrite URI="..." attributes inside #EXT-X-KEY or #EXT-X-MEDIA tags
        return line.replace(/URI="([^"]+)"/g, (_m, uri: string) => {
          try {
            const abs = new URL(uri, baseUrl).toString();
            return `URI="/api/stream-proxy?url=${encodeURIComponent(abs)}"`;
          } catch {
            return `URI="${uri}"`;
          }
        });
      }
      try {
        const abs = new URL(trimmed, baseUrl).toString();
        return `/api/stream-proxy?url=${encodeURIComponent(abs)}`;
      } catch {
        return line;
      }
    })
    .join('\n');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'ssegu-tv' });
  });

  app.get('/api/home', async (_req, res) => {
    try {
      const home = await getHomeFeed();
      res.json(home);
    } catch {
      res.status(502).json({ error: 'Unable to load Ssegu TV lineup right now.' });
    }
  });

  app.get('/api/directories', async (_req, res) => {
    try {
      const dirs = await getDirectories();
      res.json(dirs);
    } catch {
      res.status(502).json({ error: 'Unable to load channel directories right now.' });
    }
  });

  app.get('/api/browse', async (req, res) => {
    try {
      const mode = typeof req.query.mode === 'string' ? req.query.mode : 'live';
      const slug = typeof req.query.slug === 'string' ? req.query.slug : '';
      const page = typeof req.query.page === 'string' ? Number(req.query.page) : 1;
      const result = await browseCatalog({ mode, slug, page: Number.isFinite(page) ? page : 1 });
      res.json(result);
    } catch {
      res.status(502).json({ error: 'Unable to load channels for this view.' });
    }
  });

  app.get('/api/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const results = await searchChannels(q);
      res.json(results);
    } catch {
      res.status(502).json({ error: 'Search is temporarily unavailable.' });
    }
  });

  app.get('/api/surprise', async (_req, res) => {
    try {
      const channel = await getSurpriseChannel();
      res.json({ channel });
    } catch {
      res.status(502).json({ error: 'Unable to pick a random channel right now.' });
    }
  });

  app.get('/api/channels/:slug', async (req, res) => {
    try {
      const detail = await getChannelDetail(req.params.slug);
      res.json(detail);
    } catch {
      res.status(404).json({ error: 'Channel broadcast details could not be loaded.' });
    }
  });

  app.get('/api/stream-proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const targetUrl = validateProxyUrl(rawUrl);
    if (!targetUrl) {
      res.status(400).json({ error: 'Invalid stream URL' });
      return;
    }

    try {
      const upstream = await fetch(targetUrl.toString(), {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          Accept: '*/*',
        },
        redirect: 'follow',
      });

      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }

      const finalUrl = validateProxyUrl(upstream.url) || targetUrl;
      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      const isPlaylist =
        contentType.includes('mpegurl') ||
        finalUrl.pathname.toLowerCase().endsWith('.m3u8');

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-store');

      if (isPlaylist) {
        const text = await upstream.text();
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.send(rewritePlaylistLines(text, finalUrl));
        return;
      }

      res.setHeader('Content-Type', contentType);
      const arrayBuf = await upstream.arrayBuffer();
      res.send(Buffer.from(arrayBuf));
    } catch {
      res.status(502).json({ error: 'Stream relay error' });
    }
  });

  app.post('/api/inquiries', (req, res) => {
    const body = req.body as {
      type?: unknown;
      name?: unknown;
      email?: unknown;
      channel?: unknown;
      message?: unknown;
    };
    const type = body?.type === 'takedown' ? 'takedown' : body?.type === 'contact' ? 'contact' : null;
    const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const email = typeof body?.email === 'string' ? body.email.trim().slice(0, 160) : '';
    const channel = typeof body?.channel === 'string' ? body.channel.trim().slice(0, 180) : '';
    const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 2000) : '';

    if (!type || !name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      res.status(400).json({ error: 'Please provide a valid name, email address, and message.' });
      return;
    }
    if (type === 'takedown' && !channel) {
      res.status(400).json({ error: 'Please specify the channel name or URL to remove.' });
      return;
    }

    const referenceId = `${type === 'takedown' ? 'TD' : 'CT'}-${Date.now().toString(36).toUpperCase()}`;
    console.log(`[Ssegu TV ${type}] ${referenceId} from ${email} (${channel || 'general'})`);
    res.json({ ok: true, referenceId, receivedAt: new Date().toISOString() });
  });

  app.get('/sitemap.xml', (_req, res) => {
    const prodSitemap = path.resolve(__dirname, 'dist', 'sitemap.xml');
    const publicSitemap = path.resolve(__dirname, 'public', 'sitemap.xml');
    const target = IS_PROD && fs.existsSync(prodSitemap) ? prodSitemap : publicSitemap;
    if (fs.existsSync(target)) {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.sendFile(target);
      return;
    }
    res.status(404).send('Sitemap not generated yet');
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*all', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ssegu TV server listening on http://localhost:${PORT}`);
    // Refresh public/sitemap.xml during bootstrap without blocking startup
    generateSitemap().catch(() => {});
  });
}

startServer().catch((err) => {
  console.error('Failed to start Ssegu TV server:', err);
  process.exit(1);
});
