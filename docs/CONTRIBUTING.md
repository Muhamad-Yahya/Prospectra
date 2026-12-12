# Contributing to Prospectra

Thank you for contributing to **Prospectra**. Please follow these guidelines to keep changes consistent with the codebase and architecture.

---

## 1. Development Setup

1. Ensure Node.js `18.18+` (or `20+`) and `npm` are installed.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure `.env.local` with a valid `OLOSTEP_API_KEY` (never commit `.env.local` or hardcode tokens).
4. Start the local server:
   ```bash
   npm run dev
   ```

---

## 2. Project Conventions

- **Framework**: Next.js App Router (`src/app/`). Pages that consume `useScoutIQ()` or React hooks must include `"use client";`.
- **Path Aliases**: Use `@/*` (mapped to `./src/*` in `tsconfig.json`) for internal imports.
- **Visual Design**: Preserve the warm editorial, ledger-inspired aesthetic defined in `src/app/globals.css` (`#f7f5f0` canvas, `#fcfbf9` surface, `#e2ddd5` borders, `#b85028` primary accent, `Newsreader` + `DM Sans` + `JetBrains Mono`). Avoid gradients, neon glows, or unrelated redesigns.
- **Persistence Compatibility**: Do **not** rename or remove `STORAGE_KEY = "scoutiq-workspace-v1"` in `src/context/ScoutIQContext.tsx` without an explicit migration path for existing browser workspaces.

---

## 3. TypeScript Practices

- `tsconfig.json` enforces `"strict": true`. Avoid `any` and keep exported types explicit.
- Keep domain types synchronized between:
  - `src/context/ScoutIQContext.tsx` (`SearchBrief`, `Lead`, `Signal`, `Research`, `ActivityEvent`)
  - `src/lib/qualification.ts` (`QualificationInput`, `QualificationResult`, `QualificationBreakdownItem`)
- Guard nullable fields carefully (for example, `research.pageStatus` can be `number | null` in context and is normalized with `research.pageStatus ?? 0` before calling `calculateQualification`).

---

## 4. Component Organization

- **Shared layout components** belong in `src/components/layout/` (`Sidebar.tsx`, `WorkspaceShell.tsx`).
- **Feature components** belong in `src/components/` (`LeadQualification.tsx`, `LeadRanking.tsx`).
- **Pure client/domain utilities** belong in `src/lib/` (`qualification.ts`, `export-csv.ts`). Keep scoring logic deterministic, pure, and free of side effects so it remains safe inside `useMemo`.

---

## 5. API Integration Practices

- Keep all `OLOSTEP_API_KEY` access strictly inside server-side Node.js route handlers (`export const runtime = "nodejs"` in `src/app/api/*`).
- Validate every incoming request body with `zod` before making upstream requests.
- Enforce URL sanitization (`http:` / `https:` only, blocking `localhost`, `.local`, `.internal`) and request timeouts (`AbortSignal.timeout`) on external fetches.
- Map upstream failures (`401`, `429`, `422`, timeouts) to clear, actionable JSON error messages without leaking raw credentials.

---

## 6. Verification & Build Checks

There is **no automated test framework** (such as Jest, Vitest, or Playwright) currently configured in `package.json`. Before submitting changes, verify your work using the available scripts and manual checks:

1. **TypeScript check**:
   ```bash
   npx tsc --noEmit
   ```
2. **Production build**:
   ```bash
   npm run build
   ```
3. **Linting** (where ESLint/Next resolver is available in the workspace environment):
   ```bash
   npm run lint
   ```
4. **Manual smoke test**:
   - Verify affected routes (`/`, `/discover`, `/leads`, `/leads/[id]`, `/research`, `/activity`) in a browser.
   - Check LocalStorage persistence across a page refresh and verify CSV export if touching lead or qualification data.

---

## 7. Pull Request Guidelines

- Keep PRs focused on a single feature, fix, or documentation improvement.
- Update relevant documentation (`FEATURES.md`, `docs/API.md`, `docs/DATA_MODEL.md`, or `CHANGELOG.md`) when changing routes, schemas, or scoring rules.
- Describe how you verified the change (`npx tsc --noEmit`, `npm run build`, and manual checks performed).
