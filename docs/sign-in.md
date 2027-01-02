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
6. In **Audience**, choose **Publish app**.

### 2. Cloudflare

1. In **Workers & Pages**, choose **Create application**, then **GitHub**, and select this repository.
2. Name it `scorecards-api`. Leave the build command empty, keep the deploy command `npx wrangler deploy`, and turn off
   builds for other branches. Every push to `main` then deploys the Worker.
3. In the Worker's **Settings > Variables and Secrets**, add three entries of the type **Secret**:

| Name | Value |
| --- | --- |
| `GOOGLE_CLIENT_ID` | The client ID |
| `GOOGLE_CLIENT_SECRET` | The client secret |
| `SESSION_SECRET` | A long random text, such as the output of `openssl rand -base64 32` |

<https://scorecards.soleware.eu/api/auth/session> should now list Google. Errors are in the Worker's logs.

## Another provider

Add a line to `server/providers.ts`, set its `<ID>_CLIENT_ID` and `<ID>_CLIENT_SECRET`, and register
`https://scorecards.soleware.eu/api/auth/callback/<id>` with the provider. It has to support OpenID Connect discovery
and client secrets in the request body. Mention it on the privacy page too.

## On your computer

Create `.dev.vars` (ignored by git) with the three secrets and `APP_ORIGIN=http://localhost:5173`, and add
`http://localhost:5173/api/auth/callback/google` to the client's redirect URIs. Then run `npx wrangler@4 dev` next to
`npm run dev`.
