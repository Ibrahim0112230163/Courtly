# Courtly assessment submission

**Status: not ready to submit until the live links and deployed role logins below are verified.**

**Topic and roles:** Courtly is a sports court booking platform with Player, Court Owner, and Admin roles.

| Required item | Current result |
| --- | --- |
| Client GitHub repository | https://github.com/Ibrahim0112230163/courtly-client — public, with separate commit history |
| Server GitHub repository | https://github.com/Ibrahim0112230163/courtly-server — public, with separate commit history |
| Live client | Pending deployment; assigned Vercel domain: `https://courtly-hazel.vercel.app` |
| Live server | Render API access verified; deployment pending |
| Hosted PostgreSQL | Render API access verified; provisioning pending |
| Player test login | `player@courtly.local` — deployed password and login verification pending |
| Owner test login | `owner@courtly.local` — deployed password and login verification pending |
| Admin test login | `admin@courtly.local` — deployed password and login verification pending |

## Verified

- Both GitHub repositories are public. Their existing frontend and API CI checks passed.
- Vercel's existing `courtly` project is configured for Next.js on Node 24.
- Render API access to the assessment workspace has been verified. No hosted database or API service has been created yet.
- Local Stripe sandbox checkout, signed webhook, role dashboards, approval, refund, declined-card, and abandoned-checkout checks passed. See [the acceptance report](server/docs/STRIPE_VERIFICATION.md).
- The Stripe setup helper and acceptance report are published in the server repository at commit `91ba440`.
- The user confirmed that local Google sign-in successfully opened the Player dashboard. Live-domain Google sign-in remains to be checked after deployment.

## Required account steps and live acceptance

1. Provision the Express service and PostgreSQL database using the verified Render account access and the existing deployment configuration.
2. In Google Auth Platform, ensure `https://courtly-hazel.vercel.app` is authorized as a JavaScript origin for the configured Web client. Local Google sign-in has now been confirmed by the user; repeat it on the deployed frontend.
3. Deploy both applications, configure the hosted Stripe webhook, and seed the hosted demo accounts with a deployment-specific password.
4. Verify all three role logins, direct dashboard reloads, Google login, and sandbox checkout/refund on the actual live site.
5. Replace the pending entries above with the verified live URLs and reviewer login details.
