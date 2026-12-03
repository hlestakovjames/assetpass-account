# AssetPass Account Center

The standalone central account-management application for AssetPass.

This repository is intentionally separate from the AssetPass App, Marketplace and backend. It uses the existing AssetPass backend identity and authentication services; it must not create a second identity store or weaken host-only browser session boundaries.

## Product boundary

- **Account Center:** central profile, account security, sessions and central privacy/consent capabilities where supported by backend contracts.
- **AssetPass App:** Individual, Organisation and Platform operating workspaces and App-specific workflows.
- **AssetPass Marketplace:** Marketplace participation, seller/listing and Marketplace Administrator operations.

Account Center is not a fourth App workspace and does not own Marketplace operations.

## Local development

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
```

The application runs at `http://localhost:3000`.

## Environment

Copy `.env.example` to `.env.local` for local development.

- `ASSET_PASS_BACKEND_ORIGIN`: server-only backend origin (local default: `http://localhost:3001`).
- `ASSET_PASS_PUBLIC_ORIGIN`: exact Account Center browser origin (local default: `http://localhost:3000`).

Production requires both values and HTTPS for the backend origin. Never expose backend configuration or credentials in client bundles.

## Deployment policy

Vercel Git deployments are restricted by `vercel.json` to the `main` branch. Feature branches and pull-request branches must not create Vercel deployments. Pull requests are validated through GitHub Actions.

This repository does not yet have a Vercel project, domain, production environment variables or deployment configured.

## Security baseline

- Same-origin Next.js BFF for backend API calls.
- Host-only HttpOnly refresh cookie; no shared parent-domain cookie.
- CSRF and Origin validation delegated to the existing backend contract.
- No tokens in localStorage, sessionStorage, URLs or client-readable cookies.
- No fake profile, session, invitation, consent or membership data.
- Backend remains authoritative for identity and all account mutations.

See the central Account Center architecture proposal in `assetpass-docs/identity/central-account-center-architecture.md`.
