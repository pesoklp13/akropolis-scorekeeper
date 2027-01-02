# Optional sign-in

Scorecards consumes the Soleware authentication API on the same origin.
The app works offline without an account. No Google credentials, infrastructure
identifiers or Worker deployment tools are required to build the frontend.

- GET /api/auth/session returns providers and an optional account. The frontend
  types are in src/domain/account.ts. When unavailable, hide sign-in.
- Open /api/auth/login/google in the browser. The platform handles the callback
  and returns to /#/settings or /#/settings/sign-in/{reason}.
- POST /api/auth/logout ends the session. Keep the request on the same origin.

Keep /api/ outside the service worker navigation fallback. For local sign-in
Vite proxies /api to localhost:8787. Without a local API, sign-in stays hidden.
The Playwright account tests stub the API and need no live OAuth configuration.

Platform maintainers manage the provider registration, client configuration,
session secrets, Worker code and releases in soleware-infrastructure.
