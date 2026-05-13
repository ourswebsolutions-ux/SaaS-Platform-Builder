# AutoSocial AI

AI-powered social media automation SaaS — businesses connect LinkedIn/Facebook, configure their brand, and let AI generate and schedule posts automatically.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port varies, proxied at /api)
- `pnpm --filter @workspace/dashboard run dev` — run the dashboard frontend (proxied at /)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string (auto-provisioned)
- Required env: `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` — auto-provisioned by Replit Clerk integration

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, wouter, TanStack Query, shadcn/ui, Tailwind CSS, Recharts
- API: Express 5 + Clerk auth middleware
- DB: PostgreSQL + Drizzle ORM
- Auth: Clerk (Replit-managed)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — generated Zod schemas used by the server (do not edit)
- `lib/db/src/schema/` — Drizzle table definitions: `businesses.ts`, `socialAccounts.ts`, `posts.ts`
- `artifacts/api-server/src/routes/` — Express route handlers: `businesses.ts`, `socialAccounts.ts`, `posts.ts`, `dashboard.ts`
- `artifacts/api-server/src/middlewares/clerkProxyMiddleware.ts` — Clerk proxy middleware
- `artifacts/dashboard/src/pages/` — React pages: dashboard, businesses, posts, accounts, settings, sign-in, sign-up
- `artifacts/dashboard/src/components/` — Shared components: app-layout, status-badge

## Architecture decisions

- Contract-first OpenAPI: all API types derive from `lib/api-spec/openapi.yaml` via Orval codegen
- Clerk auth is proxied through the Express server so the frontend and auth share one domain
- Each API route uses `getAuth(req)` from `@clerk/express` to get the authenticated userId — no session cookies, no JWTs to manage
- Social media access tokens are stored encrypted at rest (access token stored as plain text in MVP; production should add encryption)
- AI post generation is stubbed with templated content — wire in a real LLM (OpenAI/Gemini via Replit AI integrations) for production

## Product

- **Dashboard** — overview stats (total posts, success rate, scheduled, accounts), activity feed, platform chart
- **Businesses** — create/edit/delete business profiles with multi-step onboarding (company info, brand tone, post types, frequency)
- **Posts** — list all posts with filter by status/platform, approve drafts, publish immediately, delete
- **Accounts** — connect LinkedIn/Facebook social accounts with access tokens
- **Settings** — Clerk user profile management

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml` before touching any route or frontend code
- Body schemas in OpenAPI must be entity-shaped (e.g. `BusinessInput`) not operation-shaped (e.g. `CreateBusinessBody`) to avoid TS2308 collisions
- DB push command: `pnpm --filter @workspace/db run push`
- The Clerk proxy middleware must be mounted BEFORE cors/body-parsers in app.ts

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
