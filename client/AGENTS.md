# Client: agent notes

React SPA for Bitly. Read [../AGENTS.md](../AGENTS.md) first — universal building rules live there. This file adds frontend-specific conventions.

v0 is one page: a form that turns a long URL into a short one, with optional alias and expiration date. No auth, no users, no routing. API contract and error codes are in [architecture.md](../docs/architecture.md#api-contract).

Read [PRODUCT.md](PRODUCT.md) (users, wording) and [DESIGN.md](DESIGN.md) (colors, type, components) before changing the UI. The UI calls the product Curt and an alias a "custom ending".

## Stack

- **Plain React SPA** (Vite + TypeScript, strict). **Not Next.js** — do not suggest Next, SSR, server components, or file-based routing.
- **Tailwind CSS** for styling. No CSS modules, styled-components, Emotion, or `.module.css` files for component styles. Global theme tokens live in `src/index.css`.
- **shadcn/ui** for UI primitives. Add components with `pnpm dlx shadcn@latest add <name>` — don't hand-roll what shadcn already ships.
- **No router.** There is only one page.

## Package manager

**`pnpm` only.** Do not use `npm install` or `yarn add`. The lockfile is `pnpm-lock.yaml`. If you see `package-lock.json` or `yarn.lock` appear, that's a bug — delete it.

**Minimum release age: 7 days.** Configured in the root `pnpm-workspace.yaml` (`minimumReleaseAge: 10080` minutes). Not in `.npmrc`: pnpm 11+ ignores it there. pnpm will refuse to install any package version published less than 7 days ago. This defends against typosquat / compromised-release attacks where a malicious version of a popular package goes live and gets pulled within hours.

If a fresh package is genuinely required (e.g. urgent security fix in a dep we already use), add its exact version to `minimumReleaseAgeExclude` and justify in the commit message — don't lower the global threshold.

## Dependency policy

See universal policy in [../AGENTS.md](../AGENTS.md). Frontend-specific:

- **HTTP:** use native `fetch`, only in `src/api.ts`. **No axios, ky, got, superagent, redaxios.**
- **Dates:** use native `Date` and `Intl.DateTimeFormat`. No moment, dayjs, date-fns unless genuinely needed.
- **Utilities:** use native `Array` / `Object` / `Map` methods. No lodash, ramda.
- **State:** `useState` / `useReducer` / `useContext` first. Only reach for external state libraries when the pain is real.
- **Forms:** native `<form>` + `FormData` first.
- **Validation:** only add a schema library when we actually need runtime validation at boundaries.
- **UI components:** shadcn primitives via `pnpm dlx shadcn@latest add <name>`. Don't hand-roll what shadcn already ships.

Before adding a package, check:

1. Is there a native browser or TS/JS API that does this?
2. Does shadcn/ui already cover it?
3. Is it small, well-maintained, and worth the maintenance cost?

If yes to (3), add it — but flag the decision in the commit message.

## Layout

```text
client/
├── src/
│   ├── components/
│   │   ├── create-url-form.tsx    # Long URL, alias, expiration date
│   │   ├── ending-preview.tsx     # Shows the typed alias in flags
│   │   ├── flag-hoist.tsx         # A code as a row of signal flags
│   │   ├── flag.tsx               # One flag
│   │   ├── short-url-result.tsx   # Short URL with a copy button, replaces the form
│   │   └── ui/                    # shadcn primitives
│   ├── lib/
│   │   ├── signal-flags.ts        # Flag drawings
│   │   └── utils.ts               # shadcn `cn` helper
│   ├── api.ts                     # POST /urls call and error mapping
│   ├── App.tsx                    # The only page
│   ├── main.tsx
│   └── index.css                  # Tailwind directives + global theme tokens
├── index.html
├── vite.config.ts                 # Includes the dev proxy for /urls
├── tsconfig.json
└── package.json
```

Keep imports consistent with the `@/*` alias (e.g. `@/api`, `@/components/ui/button`).

## Code style (frontend-specific)

- **TypeScript strict.** No `any` unless there's no alternative; prefer `unknown` and narrow.
- **Small, composable functions and components** over clever abstractions. Three similar lines > a premature generic.
- **One component = one file.** Components stay small enough to fit on one screen.
- **Tailwind classes inline.** No CSS modules, styled-components, Emotion, or `.module.css` for component styles. Global tokens live in `src/index.css`.

## Configuration

The client has no environment config: no `.env`, no `VITE_*` variables, no `import.meta.env` reads for settings.

## Backend integration

- Talks to the Fastify server in `../server` over JSON. v0 uses one endpoint: `POST /urls`.
- Call the relative path `/urls`; never hardcode the server origin in `src/`. The Vite dev proxy forwards it in development, nginx does in Docker. No CORS setup needed.
- Components call `createUrl` from `@/api`, never `fetch` directly.
- Omit `customAlias` and `expiresAt` when empty. Send `expiresAt` as an ISO UTC string.
- Errors come as `{ error, message }`. `api.ts` maps them to a typed `ApiError` and tells network failures apart from HTTP errors. Show `409` (alias taken) next to the alias field.
- Show `shortUrl` exactly as returned; do not build it on the client.
- The server owns all rules. Client-side checks are only for faster feedback.

## Testing

**No frontend tests.** Do not write `*.test.ts` / `*.test.tsx` files or introduce a test runner. We verify the frontend manually in the browser plus `pnpm tsc --noEmit` and `pnpm lint`. If you find yourself reaching for vitest, Playwright, or Cypress — stop. That's not what this project does. Correctness for shared logic comes from keeping it simple and well-typed, not from a test suite.

## Anti-patterns (rejected)

- Adding env config, a router or auth in v0.
- Calling `fetch` outside `src/api.ts`.
- Importing an HTTP library when `fetch` would do.
- Mixing client state libraries (Zustand + Jotai + Redux) for one project.
- `any` annotations to silence the type-checker.
- Custom CSS files / styled-components alongside Tailwind.
- Re-implementing a shadcn primitive by hand.
- Reaching for Next.js, SSR, or any framework that requires a Node server in front of the SPA.