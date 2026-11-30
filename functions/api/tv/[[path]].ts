import {
  browseCatalog,
  getChannelDetail,
  getDirectories,
  getHomeFeed,
  getSurpriseChannel,
  searchChannels,
} from '../../../t44v/server/catalog.ts';

interface PagesFunctionContext {
  request: Request;
  params: { path?: string };
}

const JSON_HEADERS = {
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
};

const STREAM_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Range',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function textError(message: string, status: number) {
  return new Response(message, {
    status,
    headers: {
      ...STREAM_HEADERS,
      'Cache-Control': 'no-store',
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function rewritePlaylist(
  request: Request,
  slug: string,
  playlist: string,
  baseUrl: URL,
  allowedOrigins: Set<string>
) {
  const rewrite = (value: string) => {
    try {
      const target = new URL(value, baseUrl);
      if (target.protocol !== 'https:' || !allowedOrigins.has(target.origin)) return value;
      const proxy = new URL('/api/tv/stream-proxy', request.url);
      proxy.searchParams.set('slug', slug);
      proxy.searchParams.set('url', target.toString());
      return proxy.pathname + proxy.search;
    } catch {
      return value;
    }
  };

  return playlist
    .split(/\r?\n/)
    .map((line) => {
      if (!line.trim()) return line;
      if (line.trim().startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => 'URI="' + rewrite(uri) + '"');
      }
      return rewrite(line.trim());
    })
    .join('\n');
}

async function streamProxy(request: Request) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return textError('Only GET and HEAD requests are accepted.', 405);
  }

  const requestUrl = new URL(request.url);
  const slug = requestUrl.searchParams.get('slug') || '';
  const rawUrl = requestUrl.searchParams.get('url') || '';
  if (!slug || !rawUrl) return textError('A channel and stream URL are required.', 400);

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return textError('Invalid stream URL.', 400);
  }
  if (target.protocol !== 'https:') return textError('Only HTTPS streams are allowed.', 403);

  try {
    const detail = await getChannelDetail(slug);
    const allowedOrigins = new Set(
      detail.streams.flatMap((stream) => {
        try {
          const parsed = new URL(stream.url);
          return parsed.protocol === 'https:' ? [parsed.origin] : [];
        } catch {
          return [];
        }
      })
    );
    if (!allowedOrigins.has(target.origin)) return textError('Stream URL is not allowed.', 403);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const headers = new Headers({
        Accept: 'application/vnd.apple.mpegurl, video/mp2t, video/*, */*',
      });
      const range = request.headers.get('Range');
      if (range) headers.set('Range', range);

      const upstream = await fetch(target.toString(), {
        method: request.method,
        headers,
        redirect: 'follow',
        signal: controller.signal,
      });

      let finalUrl: URL;
      try {
        finalUrl = new URL(upstream.url || target.toString());
      } catch {
        return textError('Invalid upstream response.', 502);
      }
      if (!allowedOrigins.has(finalUrl.origin)) {
        return textError('The stream provider redirected to an unapproved host.', 502);
      }

      const responseHeaders = new Headers(upstream.headers);
      Object.entries(STREAM_HEADERS).forEach(([key, value]) => responseHeaders.set(key, value));
      responseHeaders.set('Cache-Control', 'no-store');

      const contentType = upstream.headers.get('Content-Type') || '';
      const isPlaylist =
        contentType.toLowerCase().includes('mpegurl') ||
        finalUrl.pathname.toLowerCase().endsWith('.m3u8');

      if (!isPlaylist || request.method === 'HEAD') {
        return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
      }

      const playlist = await upstream.text();
      responseHeaders.set('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
      responseHeaders.delete('Content-Length');
      return new Response(
        rewritePlaylist(request, slug, playlist, finalUrl, allowedOrigins),
        { status: upstream.status, headers: responseHeaders }
      );
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    const timedOut = error instanceof Error && error.name === 'AbortError';
    return textError(timedOut ? 'Stream provider timed out.' : 'Stream provider unavailable.', 504);
  }
}

export async function onRequest(context: PagesFunctionContext) {
  const { request } = context;
  const parts = (context.params.path || '').split('/').filter(Boolean);
  const route = parts[0] || '';
  const url = new URL(request.url);

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: STREAM_HEADERS });
  }

  if (route === 'stream-proxy') return streamProxy(request);

  if (route === 'health' && request.method === 'GET') {
    return json({ ok: true, service: 'ssegu-tv' });
  }

  if (route === 'home' && request.method === 'GET') {
    try {
      return json(await getHomeFeed());
    } catch {
      return json({ error: 'Unable to load Ssegu TV lineup right now.' }, 502);
    }
  }

  if (route === 'directories' && request.method === 'GET') {
    try {
      return json(await getDirectories());
    } catch {
      return json({ error: 'Unable to load channel directories right now.' }, 502);
    }
  }

  if (route === 'browse' && request.method === 'GET') {
    try {
      const page = Number(url.searchParams.get('page') || '1');
      return json(
        await browseCatalog({
          mode: url.searchParams.get('mode') || 'live',
          slug: url.searchParams.get('slug') || '',
          page: Number.isFinite(page) && page > 0 ? page : 1,
        })
      );
    } catch {
      return json({ error: 'Unable to load channels for this view.' }, 502);
    }
  }

  if (route === 'search' && request.method === 'GET') {
    try {
      return json(await searchChannels(url.searchParams.get('q') || ''));
    } catch {
      return json({ error: 'Search is temporarily unavailable.' }, 502);
    }
  }

  if (route === 'surprise' && request.method === 'GET') {
    try {
      return json({ channel: await getSurpriseChannel() });
    } catch {
      return json({ error: 'Unable to pick a random channel right now.' }, 502);
    }
  }

  if (route === 'channels' && parts[1] && request.method === 'GET') {
    try {
      return json(await getChannelDetail(decodeURIComponent(parts[1])));
    } catch {
      return json({ error: 'Channel broadcast details could not be loaded.' }, 404);
    }
  }

  if (route === 'inquiries' && request.method === 'POST') {
    let body: Record<string, unknown>;
    try {
      const parsed = await request.json();
      body = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? parsed as Record<string, unknown>
        : {};
    } catch {
      return json({ error: 'Please submit a valid request.' }, 400);
    }

    const type = body.type === 'takedown' ? 'takedown' : body.type === 'contact' ? 'contact' : null;
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 160) : '';
    const channel = typeof body.channel === 'string' ? body.channel.trim().slice(0, 180) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';

    if (!type || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      return json({ error: 'Please provide a valid name, email address, and message.' }, 400);
    }
    if (type === 'takedown' && !channel) {
      return json({ error: 'Please specify the channel name or URL to remove.' }, 400);
    }

    const referenceId = (type === 'takedown' ? 'TD-' : 'CT-') + Date.now().toString(36).toUpperCase();
    return json({ ok: true, referenceId, receivedAt: new Date().toISOString() });
  }

  return json({ error: 'TV API endpoint not found.' }, 404);
}
