# Scorecards API

`server/` holds the code of the `scorecards-data` Worker, which answers `/api/*` except `/api/auth/*`. It follows the
app contract in soleware-infrastructure, which owns sign-in, the Worker, the database and deployments. This
repository holds no Cloudflare secrets and deploys nothing there.

| Request | Answer |
| --- | --- |
| `GET /api/health` | `{"version":"1.0.0"}`, once the database is up to date |
| `GET /api/account` | `{"id":"…","createdAt":null}` for the person signed in, otherwise 401. `createdAt` is when the account was added to the database |

Errors are `{"error":"…"}`. Every path answers 503 while a migration fails.

The app does not use the API yet, and nothing is saved in the database. The release that first saves anything about a
person must also change the Privacy page, in English and Slovak.

## Changing it

- `npm run build:api` writes `dist-api/app.mjs`. `npm test` runs that bundle in Cloudflare's runtime with a local database.
- Add migrations to the end of `MIGRATIONS` in `server/migrations.ts` and never edit a released one. The previous
  release must still work with the new tables, because a rollback does not undo them.

## Releasing

1. Raise the version in `server/release.json` in the pull request.
2. Merging it to `main` publishes the release `api-v<version>` with `app.mjs` (`.github/workflows/release-api.yml`).
   Merges that leave the version alone publish nothing.
3. Approve that version and its checksum, which is in the release notes, in soleware-infrastructure, and deploy it there.

Immutable releases must be on in the repository settings, so that a published file can never change.
