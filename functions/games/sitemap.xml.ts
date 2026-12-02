interface PagesFunctionContext {
  request: Request;
}

const SITEMAP_HEADERS = {
  'Content-Type': 'application/xml; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400',
};

function xmlEscape(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export async function onRequest({ request }: PagesFunctionContext): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', {
      status: 405,
      headers: { ...SITEMAP_HEADERS, Allow: 'GET, HEAD' },
    });
  }

  try {
    const origin = new URL(request.url).origin;
    // Read the deployed Games catalogue itself. This keeps the sitemap in sync
    // with every game added, renamed, or removed from the GAMES array.
    const pageResponse = await fetch(new URL('/games/', origin), {
      headers: { Accept: 'text/html' },
      cf: { cacheTtl: 0, cacheEverything: false },
    });

    if (!pageResponse.ok) {
      return new Response('Games sitemap temporarily unavailable.', {
        status: 503,
        headers: { ...SITEMAP_HEADERS, 'Cache-Control': 'no-store', 'Retry-After': '300' },
      });
    }

    const html = await pageResponse.text();
    const catalogueMatch = html.match(/var\\s+GAMES\\s*=\\s*\\[([\\s\\S]*?)\\];/);
    if (!catalogueMatch) {
      return new Response('Games catalogue could not be parsed.', {
        status: 503,
        headers: { ...SITEMAP_HEADERS, 'Cache-Control': 'no-store', 'Retry-After': '300' },
      });
    }

    const games: Array<{ id: string; name: string }> = [];
    const gamePattern = /\\{\\s*id\\s*:\\s*"([^"]+)"\\s*,\\s*name\\s*:\\s*"([^"]+)"/g;
    let match: RegExpExecArray | null;
    while ((match = gamePattern.exec(catalogueMatch[1])) !== null) {
      games.push({ id: match[1], name: match[2] });
    }

    if (!games.length) {
      return new Response('No games were found in the catalogue.', {
        status: 503,
        headers: { ...SITEMAP_HEADERS, 'Cache-Control': 'no-store', 'Retry-After': '300' },
      });
    }

    const lastModified = pageResponse.headers.get('last-modified');
    const lastmod = lastModified && !Number.isNaN(Date.parse(lastModified))
      ? new Date(lastModified).toISOString()
      : null;

    const urls = [
      `  <url><loc>${xmlEscape(origin + '/games/')}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<changefreq>daily</changefreq><priority>1.0</priority></url>`,
      ...games.map((game) => {
        const loc = origin + '/games/?game=' + encodeURIComponent(game.id);
        return `  <url><loc>${xmlEscape(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<changefreq>weekly</changefreq><priority>0.7</priority></url>`;
      }),
    ];

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      '</urlset>',
    ].join('\\n');

    return new Response(request.method === 'HEAD' ? null : xml, {
      status: 200,
      headers: {
        ...SITEMAP_HEADERS,
        'X-Ssegu-Games-Count': String(games.length),
      },
    });
  } catch (error) {
    console.error('[Games sitemap] Generation failed:', error);
    return new Response('Games sitemap temporarily unavailable.', {
      status: 503,
      headers: { ...SITEMAP_HEADERS, 'Cache-Control': 'no-store', 'Retry-After': '300' },
    });
  }
}
