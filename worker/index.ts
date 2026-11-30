// Runs only for /api/* (see run_worker_first in wrangler.jsonc); the site itself is served as static assets.
export default {
  async fetch(): Promise<Response> {
    return Response.json({ error: 'Not found' }, { status: 404 })
  },
}
