# Sign-in

People can sign in with an OpenID Connect provider. For now that is Google. Signing in is optional and only shows who
is signed in: games stay in the browser.

GitHub Pages can only serve files, and Google's sign-in for websites needs a secret that must not be in the page. So
`/api/*` on the app's address goes to a small Cloudflare Worker (`server/`, configured in `wrangler.jsonc`). It follows
the authorization code flow with PKCE, checks the signed answer of the provider, and keeps the person's name, email and
id in an encrypted cookie for 30 days. It has no database.

The app shows **Account** in Settings only when the Worker answers and a provider is set up.

## Setup

### 1. Google

1. Open <https://console.cloud.google.com/auth/overview> and create or choose a project.
2. Choose **Get started**. Enter the app name and a support email, choose **External**, and enter a contact email.
3. In **Branding**, set the home page `https://scorecards.soleware.eu`, the privacy policy
   `https://scorecards.soleware.eu/#/privacy` and the authorized domain `soleware.eu`.
4. In **Clients**, choose **Create client**, then **Web application**. Under **Authorized redirect URIs** add exactly
   `https://scorecards.soleware.eu/api/auth/callback/google`. JavaScript origins stay empty.
5. Copy the client ID and the client secret. Google shows the secret only once.
6. In **Audience**, add test users while the app is in Testing. Publish separately when ready for public access.

### 2. Create the Worker before exposing it

GitHub Pages serves the frontend. The **Scorecards API** workflow deploys the Worker independently.
Do not connect a second Cloudflare Git build. Terraform in `soleware-infrastructure` owns the
`scorecards.soleware.eu/api/*` route. Keep routes out of Wrangler and leave workers.dev and preview URLs disabled.

1. In GitHub Actions settings add repository variable `CLOUDFLARE_ACCOUNT_ID` and secret `CLOUDFLARE_WORKER_TOKEN`
   (Workers Scripts Edit for the target account, no DNS or route writes). Keep the Terraform tokens in infrastructure.
2. Check that the account has no existing `scorecards-api` Worker or conflicting route. If one exists, reconcile it first.
3. Run **Scorecards API** on `main` with **bootstrap** checked once. This runs Wrangler deploy before any route exists.
   Check the Worker name and confirm there are no public URLs.
4. In the Worker's **Settings > Variables and Secrets**, add three entries of type **Secret** and deploy the changes.
   Keep the downloaded Google JSON outside the repository. Never put these values in GitHub or Terraform.

| Name | Value |
| --- | --- |
| `GOOGLE_CLIENT_ID` | The client ID |
| `GOOGLE_CLIENT_SECRET` | The client secret |
| `SESSION_SECRET` | A long random text, such as the output of `openssl rand -base64 32` |

### 3. Enable routing and verify

1. Set GitHub Actions repository variable `WORKER_AUTO_DEPLOY` to `true`. Subsequent relevant pushes to main
   upload a version and deploy its exact ID to 100% without syncing triggers. For manual releases leave bootstrap unchecked.
2. Apply the route through the infrastructure PR after reviewing a route-only plan. Leave the existing proxied CNAME intact.
3. Check that the homepage still loads and <https://scorecards.soleware.eu/api/auth/session> lists Google.
   Sign in as a test user, reload, then sign out. Unknown API paths should return JSON with status 404.
4. After the next release verify the route still works and the infrastructure plan shows no drift.

## Another provider

Add a line to `server/providers.ts`, set its `<ID>_CLIENT_ID` and `<ID>_CLIENT_SECRET`, and register
`https://scorecards.soleware.eu/api/auth/callback/<id>` with the provider. It has to support OpenID Connect discovery
and client secrets in the request body. Mention it on the privacy page too.

## On your computer

Create `.dev.vars` (ignored by git) with the three secrets and `APP_ORIGIN=http://localhost:5173`, and add
`http://localhost:5173/api/auth/callback/google` to the client's redirect URIs. Then run `npx wrangler dev` next to
`npm run dev`.
