/**
 * The OpenID Connect providers that people can sign in with.
 *
 * To add one, add a line here, set `<ID>_CLIENT_ID` and `<ID>_CLIENT_SECRET` on the Worker, and register
 * `https://<app>/api/auth/callback/<id>` as the redirect address at the provider. Everything else comes from
 * the provider's discovery document. A provider without its two settings is not offered.
 */
export interface Provider {
  id: string
  name: string
  issuer: string
}

export const PROVIDERS: readonly Provider[] = [{ id: 'google', name: 'Google', issuer: 'https://accounts.google.com' }]
