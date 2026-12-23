# Courtly system architecture

Courtly has a separately deployable Next.js frontend and Express API. Both live in this repository. PostgreSQL is the source of truth for users, court availability, bookings, and payments.

## System overview

```mermaid
flowchart TB
    Player[Player browser]
    Owner[Court owner browser]
    Admin[Admin browser]

    subgraph Frontend[Next.js frontend]
        UI[App Router pages and role dashboards]
        Query[TanStack Query cache]
        Proxy[Same-origin /api rewrite]
        UI <--> Query
        Query --> Proxy
    end

    subgraph API[Express API]
        Guard[Origin checks and rate limits]
        Auth[JWT verification and current user lookup]
        Access[Role and ownership checks]
        Routes[Court, booking, user and payment routes]
        Webhook[Raw-body Stripe webhook endpoint]
        Timer[Reservation reconciliation timer]
        Guard --> Auth --> Access --> Routes
    end

    Player --> UI
    Owner --> UI
    Admin --> UI
    Proxy --> Guard
    Routes <--> DB[(PostgreSQL)]
    Auth --> DB
    Routes <-->|Create checkout / retrieve payment / refund| Stripe[Stripe sandbox]
    Stripe -->|Signed events| Webhook
    Webhook --> DB
    Timer <--> Stripe
    Timer --> DB
    UI <-->|Google sign-in| Google[Google Identity Services]
    Routes -->|Verify ID token| Google
```

Public discovery and authentication endpoints do not require a pre-existing session. Every private endpoint verifies the JWT, reads current account permissions, and applies its role/ownership rules. The signed Stripe webhook is deliberately outside cookie authentication and Origin checks.

Development uses PGlite, an embedded PostgreSQL engine persisted on disk. Deployment uses a managed PostgreSQL connection through `pg`. The same SQL schema and queries serve both adapters; the database is never replaced by browser-local mock data.

## Request and trust boundaries

1. **Browser → Next.js:** pages provide navigation and forms. Private route guards wait for `/api/auth/me`. The browser stores an HttpOnly session cookie and sends it on same-origin requests.
2. **Next.js → Express:** `/api/*` is rewritten to `API_URL`. Private business rules remain in Express, regardless of which page makes a request.
3. **Express → PostgreSQL:** Zod validates request input. SQL parameters bind values; whitelisted fragments handle sort direction. Transactions and row locks coordinate booking changes.
4. **Express → Stripe:** stored booking amounts determine checkout totals. Only test-mode card checkout is enabled. Signed webhooks or a server-side session retrieval establish payment success.
5. **Express → Google:** Google's library verifies the ID token. A verified Google identity receives the application's own session JWT.

## Data model

```mermaid
erDiagram
    USERS ||--o{ COURTS : owns
    USERS ||--o{ BOOKINGS : reserves
    COURTS ||--o{ BOOKINGS : receives
    BOOKINGS ||--o| PAYMENTS : has

    USERS {
        uuid id PK
        text email UK
        text password_hash
        text google_sub UK
        text role
        boolean blocked
        integer session_version
    }
    COURTS {
        uuid id PK
        uuid owner_id FK
        text name
        text sport
        text area
        integer price
        integer open_hour
        integer close_hour
        timestamp deleted_at
    }
    BOOKINGS {
        uuid id PK
        uuid player_id FK
        uuid court_id FK
        date play_date
        integer hour
        integer amount
        text status
        text payment_status
        text stripe_session_id UK
        timestamp checkout_expires_at
        timestamp hold_until
        timestamp deleted_at
    }
    PAYMENTS {
        uuid id PK
        uuid booking_id FK,UK
        text stripe_session_id UK
        text stripe_payment_intent
        integer amount
        text currency
        text status
    }
```

The partial unique index on `(court_id, play_date, hour)` excludes cancelled bookings. PostgreSQL therefore rejects the second of two concurrent reservations for the same court and hour. Application checks alone would leave a race between “available” and “insert”.

Money is integer cents, and the payment currency is USD for the sandbox. Booking times use Asia/Dhaka. Soft deletion preserves references and audit history while removing courts or cancelled bookings from their normal views.

## Booking lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending: Player reserves an available hour
    Pending --> Paid: Server verifies Stripe payment
    Paid --> Approved: Owning host approves
    Approved --> Completed: Owning host completes after play
    Pending --> Cancelled: Cancel or verified expiry
    Paid --> Cancelled: Eligible cancellation and successful refund
    Approved --> Cancelled: Eligible cancellation and successful refund
    Completed --> [*]
    Cancelled --> [*]
```

A player may reschedule a pending reservation before any checkout attempt. Paid player cancellations require at least 24 hours before play. Owners and admins can cancel active bookings; owners alone approve and complete them.

## Payment reliability

```mermaid
sequenceDiagram
    actor Player
    participant Web as Next.js
    participant API as Express
    participant DB as PostgreSQL
    participant Stripe
    Player->>Web: Reserve court and hour
    Web->>API: POST /api/bookings
    API->>DB: Insert pending booking with unique slot
    DB-->>API: Booking ID and stored amount
    Web->>API: POST /api/bookings/:id/checkout
    API->>DB: Persist stable checkout attempt
    API->>Stripe: Create session with idempotency key
    Stripe-->>API: Session ID and hosted checkout URL
    API->>DB: Save session ID
    API-->>Web: Checkout URL
    Web-->>Player: Open hosted checkout
    Player->>Stripe: Sandbox card payment
    Stripe->>API: Signed completion webhook
    API->>API: Verify signature, amount, currency and booking
    API->>DB: Insert unique payment and mark booking paid
    Stripe-->>Web: Return to player dashboard
    Web->>API: Verify session again on server
    API-->>Web: Updated booking status
```

The success URL does not prove payment. Fulfillment is idempotent: repeated events leave a single payment record. Cancellation expires an open session or obtains a successful refund before releasing inventory. An uncertain checkout attempt stays held. If the process fails after Stripe creates a session but before its ID is saved, a retry uses the stable attempt parameters; unresolved cases need operator reconciliation. A production queue/outbox is a future improvement.

## Source map

| Layer                          | Main files                                              |
| ------------------------------ | ------------------------------------------------------- |
| Frontend routes                | `client/src/app/`                                       |
| Auth state and query cache     | `client/src/components/providers.tsx`                   |
| Public discovery and booking   | `court-explorer.tsx`, `court-detail.tsx`                |
| Role dashboards and forms      | `dashboard.tsx`, `court-editor.tsx`, `booking-list.tsx` |
| Browser API client             | `client/src/lib/api.ts`                                 |
| API composition and middleware | `server/src/app.js`, `auth.js`, `lib.js`                |
| Business routes                | `courts.js`, `bookings.js`, `dashboard.js`              |
| Payment integration            | `server/src/payments.js`                                |
| Persistence                    | `server/src/db.js`, `schema.sql`                        |
| Startup and reconciliation     | `server/src/index.js`                                   |
| Integration tests              | `server/test/api.test.js`                               |
| Browser tests                  | `client/test/app.spec.ts`                               |

## Bonus architecture

Booking changes atomically create notification/outbox rows through the triggers in `server/src/bonus.sql`. The email worker claims durable jobs, sends through Resend outside the transaction, and retries with a stable provider idempotency key. Notification history works without email configuration.

The same triggers increment database revisions. SSE streams observe those revisions and send cache invalidations; React refetches through TanStack Query. Public streams expose no private records, and private streams recheck session revocation and expiry. This includes updates originating in Stripe webhooks and the expiry worker.

Uploaded photos are validated and re-encoded by Sharp, then stored in `court_images` as PostgreSQL bytes with ownership and quota checks. A generated foreign key on courts preserves referenced images. PDF receipts read verified payment records; calendar exports read approved bookings. Both apply participant/admin checks before generating a file.

See [the bonus guide](BONUS.md) for APIs, operating limits and testing.

## Deployment shape and current status

- Deploy `client/` as a Next.js application and set its server-side `API_URL` before building.
- Deploy `server/` as a continuously running Node service, with `DATABASE_URL`, `FRONTEND_URL`, and provider credentials.
- Keep the database private to the API. Send Stripe webhooks directly to the API's HTTPS endpoint.
- The local app and automated tests are implemented. Real Google/Stripe sandbox acceptance and public deployment remain pending account configuration.

See [deployment instructions](../DEPLOYMENT.md) and [the setup README](../README.md).
