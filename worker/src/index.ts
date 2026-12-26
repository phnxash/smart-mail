// Smart Mail server (Cloudflare Worker). Serves the app's files, and the API at POST /api/<action> (api.ts).
// Mail never comes here: the app reads Gmail straight from the browser.
// The main file may only export the handler (the Workers runtime treats every export as an entry point).
// Files are served as they are named (html_handling "none" in wrangler.jsonc), so /install.html is not
// redirected; the Worker serves "/" itself as index.html. app/_headers adds the security headers.
import { handleApi } from './api.ts';
import type { Env } from './util.ts';

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) return handleApi(req, env);
    if (url.pathname === '/') {
      url.pathname = '/index.html';
      return env.ASSETS.fetch(new Request(url, req));
    }
    return env.ASSETS.fetch(req);
  }
} satisfies ExportedHandler<Env>;
