# Turtlescript

A kid-friendly turtle coding playground. Pick a ready-made drawing, or describe one in plain English and let AI write safe turtle code for it; the turtle draws it on the canvas and the app explains how the code works.

Production site: https://turtlescript.fun

## Run locally

```bash
npm install
npm start
```

Open http://localhost:3000.

## Development with hot reloading

Start both the backend and the Vite dev server together with one command:

```bash
npm run dev
```

Open http://localhost:5173. Vite automatically reloads the browser whenever you save changes to `public/app.js`, `public/styles.css`, or `public/index.html`. API calls to `/api/*` are proxied to the backend running on port 3000.

## Application Insights

Backend and frontend telemetry are instrumented through Azure Application Insights.

Set the connection string with:

```bash
APPLICATIONINSIGHTS_CONNECTION_STRING="InstrumentationKey=...;IngestionEndpoint=..."
```

If not set, the app uses the current built-in project connection string.

Telemetry covers:

- Server token-session flow (`/api/session/token-status`, `/api/session/token`, `/api/session/token/logout`)
- AI request lifecycle (`ai_request_started`, `ai_request_failed`, `ai_request_succeeded`, `ai_request_exception`)
- Client API telemetry from browser to server (`/api/telemetry`) with correlation ID headers (`X-Correlation-Id`)
- Prompt generation outcomes (`generate_completed` and client-side `generate_*` events)

## AI token options

- You can bring your own compatible API token from the splash screen.
- Provider models are selected automatically using app defaults (no manual model picker).
- Tokens are kept only in server memory for the current session and are never persisted.
- In-memory session tokens expire after 6 hours by default (`SESSION_TOKEN_TTL_MS` to override). `/api/session/token-status` reports this as `tokenTtlMs`, and the AI setup screen shows it so its privacy note stays accurate.
- The studio has two modes, chosen automatically:
  - **With AI** (a session key or a server `AI_API_KEY` is available): the "Draw with AI" prompt box, plus the ready-made drawings underneath.
  - **Without AI** (no key): no prompt box. The picker shows only the ready-made drawings, and the AI Debug tab is hidden.
- `POST /api/generate` returns `403` when no AI key is available.

## Ready-made drawings

The drawings in the "Pick a drawing" picker live in `public/examples.mjs`. They need no AI and load instantly. To add one, append an
entry with an `id`, `title`, `prompt`, `description`, kid-friendly `explanation`, a few `suggestions` and the turtle `code`.
`npm test` checks that every drawing parses, stays within the playground limits (max 500 steps, `forward` ≤ 500, `repeat` ≤ 50)
and fits on the 800×600 canvas.

## Design, SEO and sharing

- `public/styles.css` starts with the design tokens (colours, radii, shadows, fonts). Use them rather than new one-off values.
  Buttons are primary by default; `.secondary-button` and `.danger-button` are the only variants.
- Headings and buttons use Fredoka (SIL Open Font License), self-hosted at `public/fonts/fredoka-latin.woff2`.
- `public/index.html` carries the page title, description, canonical URL, Open Graph/Twitter tags and JSON-LD
  structured data, all pointing at `https://turtlescript.fun/`. Update them together if the domain changes, along with
  `public/robots.txt` and `public/sitemap.xml` (bump `<lastmod>` when the landing page changes).
- The turtle mark is `public/favicon.svg`. `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`/`icon-512.png` (used by
  `site.webmanifest`) and the 1200×630 social preview `og-image.png` were rendered from it and from the ready-made drawings.
- `/admin` is served with `noindex, nofollow` (meta tag and `X-Robots-Tag` header).
- `/teachers` (lesson plan and printable challenge cards) and `/privacy` are plain pages styled by the "Content pages"
  section of `styles.css`, and listed in the sitemap. The challenge-card code must stay valid Turtlescript. Keep the privacy
  page in step with what the app actually collects (telemetry events, the session cookie, gallery submissions).
- **Share** puts the drawing's code, deflated and base64url-encoded, after `#share=` in the link. Browsers don't send the
  part after `#` to the server, so shared drawings are never stored. Opening such a link loads and runs the code.
- `promo/` holds a 28-second demo clip (MP4) and a shorter GIF for posts. It isn't served by the site.

## Caching and Cloudflare

- Static files carry an `ETag`, so repeat visits get a `304 Not Modified`. Images and fonts are cached by browsers for a week.
  Public pages, scripts and styles (`public, max-age=0, s-maxage=60`) are revalidated by browsers on every load but can be
  served from Cloudflare's edge for up to a minute. The admin portal is `private, no-cache` and API responses are always
  `no-store`, so neither is kept by Cloudflare.
- The scripts are plain ES modules without hashed file names. A new release therefore has to clear Cloudflare, or visitors
  could get a mix of old and new files for up to a minute. The deploy workflow purges the zone when the `CLOUDFLARE_API_TOKEN` (Zone → Cache
  Purge permission) and `CLOUDFLARE_ZONE_ID` repository secrets are set, and warns when they are not.
- Cloudflare does not cache HTML or `.mjs` files by default. A Cache Rule for `turtlescript.fun` that excludes `/api/` and
  `/admin` marks everything else as eligible for cache, with Edge TTL set to "use cache-control header if present".
- The AI drawing rate limit (20 requests a minute) is per visitor. It reads Cloudflare's `CF-Connecting-IP`, then the last
  `X-Forwarded-For` entry added by Azure's front end. Restrict the Azure app to Cloudflare's IP ranges so nobody can reach the
  origin directly and fake `CF-Connecting-IP`.

## Community gallery and admin

- Users can submit their current drawing (code, prompt, and AI metadata) from the **Community** tab.
- Submissions include name and email for admin follow-up; email addresses are never returned by the public gallery API.
- Public gallery data is available at `GET /api/gallery` and only shows **accepted** entries.
- Admin portal is available at `/admin` and requires `ADMIN_PORTAL_PASSWORD` for API actions.
- Admin APIs:
  - `GET /api/admin/submissions`
  - `POST /api/admin/submissions/:id/decision` with `{ "decision": "accept" | "reject" }`
- When accepted, entries receive AI-generated tags (with a local fallback tagger).
- Configure Azure Table storage using:

```bash
COMMUNITY_GALLERY_TABLE_SAS_URL="https://<account>.table.core.windows.net/<table>?<sas>"
COMMUNITY_GALLERY_TABLE_PARTITION="gallery"
```

- Optional admin notification webhook:

```bash
ADMIN_NOTIFICATION_WEBHOOK_URL="https://<logic-app-or-webhook-endpoint>"
```

## Test

```bash
npm test
```
