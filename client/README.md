# Courtly Web

A responsive Next.js frontend for a full-stack sports court booking app. Find a local court, reserve an hour, pay through Stripe sandbox, and track your game from a role-specific dashboard.

**Source repository:** [courtly-client](https://github.com/Ibrahim0112230163/courtly-client). **API repository:** [courtly-server](https://github.com/Ibrahim0112230163/courtly-server). **Live website:** [courtly-hazel.vercel.app](https://courtly-hazel.vercel.app). **Live API:** [courtly-api-jnr7.onrender.com](https://courtly-api-jnr7.onrender.com/api/health).

Live role logins, intended-page redirects, dashboard reloads at mobile/tablet/desktop widths, search/pagination, and Stripe sandbox checkout/refund passed on 24 December 2026. The live Google origin still needs authorization in Google Cloud. See [deployment status](docs/DEPLOYMENT_STATUS.md).

## Run

```sh
npm install
npm run dev
```

Use Node.js 22+. Start the separate Courtly Express API on port 4000. The frontend runs on **http://localhost:3000**. To change the API destination, copy `.env.example` to `.env.local` and set `API_URL` before building. The variable is server-side only; browser components call `/api`.

## Pages and roles

- `/` — landing page, sports, featured database-backed courts, and booking explanation.
- `/courts` — search, sport/area/indoor filters, sorting, pagination, empty/loading/error states.
- `/courts/[id]` — court details, availability, one-hour reservation, and checkout.
- `/login`, `/register` — password and Google sign-in, intended-route redirect.
- `/dashboard/player` — own booking history, stats, payment, rescheduling, cancellation and removal.
- `/dashboard/owner` — court CRUD, own court bookings, approval/completion, revenue statistics.
- `/dashboard/admin` — all bookings, statistics, user roles/blocking, all verified payments.
- `/host` — how a player can become an approved court owner.

The local login page includes demo role buttons. All demo accounts use `CourtlyDemo123!`:

| Role   | Email                |
| ------ | -------------------- |
| Player | player@courtly.local |
| Owner  | owner@courtly.local  |
| Admin  | admin@courtly.local  |

The hosted assessment uses these same role emails with a deployment-specific password supplied separately to the reviewer. The local password above does not work on the hosted site.

## Stack and decisions

Next.js App Router, React, TypeScript, TanStack Query, Lucide icons, Google Identity Services, and plain responsive CSS. The API uses Express and PostgreSQL.

The JWT stays in an **HttpOnly cookie**, not in React state or localStorage. React loads the current user from `/api/auth/me`. The route guard waits for that request before rendering a private dashboard or redirecting to login. The Express API independently enforces roles and ownership; client guards provide navigation behavior, not the security boundary.

**Design decision:** Next's same-origin rewrite forwards `/api` to the separate API deployment. This adds a network hop but makes secure cookie behavior consistent between development and production and avoids depending on third-party cookies. The `next` login parameter is restricted to internal relative paths.

TanStack Query caches server data, refetches booking availability, and invalidates affected views after changes. The user's auth cache remains attached during login; clearing all active query observers would cause an incorrect redirect. Prices are formatted from integer cents. Dates are displayed in the venue's Dhaka timezone.

The seed photographs and fonts are bundled locally. Photo sources are listed in `public/images/README.md`; font licenses are included in `public/fonts/`. The sample courts are fictional, and the images are illustrative.

## Bonus features

Each dashboard has a live connection indicator and a Notifications inbox with unread counts, mark-as-read, pagination and email preferences. Owners upload court photos with validation and a preview. Eligible bookings offer PDF receipts and calendar files; admin payment rows also offer receipts. SSE events invalidate TanStack Query caches, with automatic reconnection and a polling fallback.

See [the bonus walkthrough](docs/BONUS.md) for a two-browser demonstration, email configuration, upload limits and acceptance checks.

## Verify

```sh
npm run typecheck
npm run build
npm exec playwright install chromium
# With the sibling server folder installed; ports 3000 and 4000 must be free:
npm run test:e2e
```

Playwright starts the sibling `../server` API and Next.js automatically. It uses a disposable in-memory database; your `.env` database and external credentials are not used. Keep ports 3000 and 4000 free. Clone the client and server repositories into sibling folders named `client` and `server` to run these tests.

The browser tests cover public discovery and pagination, mobile layout, login redirects and private refresh, booking create/edit/cancel/remove, owner court CRUD, and admin navigation. The API's separate tests cover permissions, concurrent bookings and payment verification. Google/Stripe need credentials and real sandbox acceptance testing before submission.

## Deploy

Deploy as a Next.js application. Set `API_URL` to the deployed API origin before `npm run build`. On a Node host, use `npm start`. Set the API's `FRONTEND_URL` to the final HTTPS frontend origin. Google and Stripe credentials live on the API, never in client public environment variables.

See [deployment instructions](docs/DEPLOYMENT.md), [the complete project specification](docs/PROJECT.md), and [the Bangla interview guide](docs/INTERVIEW_GUIDE.md).

See [account and credential setup](docs/ACCOUNT_SETUP.md) to enable Google login, Stripe sandbox and live hosting.
