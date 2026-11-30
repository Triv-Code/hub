// Runs only for /api/* (see run_worker_first in wrangler.jsonc); the site itself is served as static assets.
import { handleContact } from './contact'

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url)

    if (pathname === '/api/contact') return handleContact(request, env)

    return Response.json({ error: 'Not found' }, { status: 404 })
  },
} satisfies ExportedHandler<Env>
