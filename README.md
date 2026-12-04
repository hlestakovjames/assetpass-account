# AssetPass Account Center

The standalone central account-management application for AssetPass. It reuses the existing backend identity, profile, password and refresh-session services. It does not create a second identity store.

## AssetPass brand assets

The Account Center uses the shared AssetPass visual identity. Keep the official transparent wordmark at `public/brand/assetpass-wordmark.png` and the orbiting emblem at `public/brand/assetpass-emblem.png`. The wordmark is used in the sign-in and authenticated account headers; the emblem is used for the browser favicon, shortcut icon and Apple touch icon. Source assets are maintained in `assetpass-app/public/brand/`; copy the approved files rather than recreating or recolouring the logo. Preserve transparent backgrounds and aspect ratios.

## Product boundary

- **Account Center:** sign-in, central personal profile, password change/recovery, sign out and sign out-all, active-session inventory and per-session revocation, plus a read-only overview of App/Marketplace entitlements and organisation memberships.
- **AssetPass App:** Individual, Organisation and Platform workspaces and their operational workflows.
- **AssetPass Marketplace:** Marketplace participation, seller/listing and Marketplace Administrator operations.

Account Center is not a fourth App workspace. Organisation administration, invitations, Marketplace activity and product-specific consent decisions remain in their authoritative products.

## Implemented backend contract

The frontend uses the existing `/api/v1/auth` endpoints through the same-origin BFF:

- `GET /auth/csrf`, `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`
- `POST /auth/logout`, `POST /auth/logout-all`
- `GET /auth/sessions`, `DELETE /auth/sessions/:sessionId` (implemented on backend `main` in [Backend PR #62](https://github.com/hlestakovjames/assetpass-backend/pull/62))
- `PATCH /auth/profile`, `POST /auth/change-password`
- `POST /auth/password-reset/request`, `POST /auth/password-reset/confirm`

The browser holds the short-lived access token in memory only. The refresh credential remains in the backend's host-only HttpOnly cookie. CSRF is bootstrapped from the backend and sent on cookie-authenticated mutations. No token is stored in localStorage, sessionStorage, URLs or client-readable cookies.

The active-session inventory and individual-session revocation endpoints are merged in Backend PR #62 and are available in backend `main`. The Account Center UI consumes the authenticated user's sessions; revocation targets the selected refresh-token family and is audited. Session revocation targets the complete refresh-token family. Consent editing and invitation management APIs are not exposed here; their authoritative product workflows remain unchanged.

## Local development

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

The application runs at `http://localhost:3000`.

## Environment and trusted origins

Copy `.env.example` to `.env.local`.

- `ASSET_PASS_BACKEND_ORIGIN`: server-only backend origin (local default: `http://localhost:3001`).
- `ASSET_PASS_PUBLIC_ORIGIN`: exact Account Center browser origin (local default: `http://localhost:3000`).

For production, configure the Account Center origin as an exact trusted backend browser origin (and CORS origin) before enabling login or recovery. The password recovery email uses the validated request origin to select its reset-link host. Do not broaden cookie domain scope: keep host-only cookies. The backend origin must be HTTPS in production and must never be exposed to client bundles.

## Deployment policy

Vercel Git deployments are restricted by `vercel.json` to `main`. Feature and pull-request branches remain eligible for GitHub Actions validation but must not create Vercel deployments.

The repository includes a `vercel.json` Git deployment restriction that enables `main` only. This repository cannot establish whether an external Vercel project, custom domain, production environment variables, DNS or deployment is configured; verify those in the hosting account before describing the Account Center as deployed or publicly enabled. The checked-in branch policy takes effect when the repository is connected to a Vercel project.

## Validation

GitHub Actions runs ESLint, TypeScript checking and the Next.js production build for pushes and pull requests. See the checks on the Account Center foundation pull request.

## Security baseline

- Same-origin Next.js BFF; backend origin is server-only. The proxy allowlists only the Account Center identity, profile, password, and session endpoints; it is not a general-purpose backend API tunnel. Unsafe requests require the exact configured Account Center Origin.
- Host-only HttpOnly refresh cookie; no shared parent-domain cookie.
- Backend remains authoritative for identity, password, profile and session revocation.
- No duplicate identity database or client-side token persistence.
- No fabricated profile, device/session, invitation or consent data; session rows come from authenticated backend responses.
- All account pages are non-indexable.

See the current central Account Center architecture in `assetpass-docs/identity/central-account-center-architecture.md` and the 4 December source/documentation alignment audit.
