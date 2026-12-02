import {
  buildSitemapXml,
  fetchAllBloggerMovies,
  fetchAllBloggerPages,
} from '../../firimu-app/server/bloggerService.ts';

interface PagesFunctionContext {
  request: Request;
}

const XML_HEADERS = {
  'Content-Type': 'application/xml; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  // Edge-cache briefly to avoid repeatedly downloading the full Blogger catalogue.
  // Newly published or edited movies appear after this short cache window.
  'Cache-Control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400',
};

export async function onRequest({ request }: PagesFunctionContext): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', {
      status: 405,
      headers: { ...XML_HEADERS, Allow: 'GET, HEAD' },
    });
  }

  try {
    // Force a fresh Blogger posts feed so newly published/edited movies and their
    // Blogger updated timestamps are reflected, rather than waiting for the app cache.
    const [catalogResult, pagesResult] = await Promise.allSettled([
      fetchAllBloggerMovies(true),
      fetchAllBloggerPages(true),
    ]);

    if (catalogResult.status === 'rejected') {
      return new Response('Firimu sitemap temporarily unavailable. Please retry.', {
        status: 503,
        headers: {
          ...XML_HEADERS,
          'Cache-Control': 'no-store',
          'Retry-After': '300',
        },
      });
    }

    const pages = pagesResult.status === 'fulfilled' ? pagesResult.value : [];
    const xml = buildSitemapXml(catalogResult.value.movies, pages, 'https://ssegu.com');

    return new Response(request.method === 'HEAD' ? null : xml, {
      status: 200,
      headers: {
        ...XML_HEADERS,
        'X-Ssegu-Firimu-Movie-Count': String(catalogResult.value.movies.length),
      },
    });
  } catch (error) {
    console.error('[Firimu sitemap] Generation failed:', error);
    return new Response('Firimu sitemap temporarily unavailable. Please retry.', {
      status: 503,
      headers: {
        ...XML_HEADERS,
        'Cache-Control': 'no-store',
        'Retry-After': '300',
      },
    });
  }
}
