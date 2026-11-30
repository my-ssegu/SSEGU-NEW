interface PagesFunctionContext {
  request: Request;
  params: { path?: string[] };
  next: () => Promise<Response>;
  env: {
    ASSETS: {
      fetch(input: Request | string | URL, init?: RequestInit): Promise<Response>;
    };
  };
}

export async function onRequest(context: PagesFunctionContext) {
  const { request } = context;
  const path = context.params.path || [];

  // Let the app shell root and all real files (JS, CSS, icons, manifests, sitemap)
  // be served normally. Only extensionless client-side routes need the SPA shell.
  if (
    (request.method !== 'GET' && request.method !== 'HEAD') ||
    path.length === 0 ||
    path.some((segment) => /\.[a-z0-9]+$/i.test(segment))
  ) {
    return context.next();
  }

  const indexUrl = new URL('/tv/index.html', request.url);
  const assetRequest = new Request(indexUrl.toString(), {
    method: request.method,
    headers: request.headers,
  });
  return context.env.ASSETS.fetch(assetRequest);
}
