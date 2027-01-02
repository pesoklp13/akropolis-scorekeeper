import { createHandler } from './auth'

/** A Cloudflare Worker that answers `/api/*` next to the app. See `wrangler.jsonc` and docs/sign-in.md. */
export default { fetch: createHandler() }
