# Technology Stack

This document lists the verified dependencies, frameworks, and tooling configured in **Prospectra** (`package.json`, `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`).

---

## Core Framework & Runtime

| Technology | Version / Spec | Purpose in Prospectra |
| --- | --- | --- |
| **Next.js** | `^16.5.1` (App Router, Turbopack) | Provides routing (`/`, `/discover`, `/leads`, `/leads/[id]`, `/research`, `/activity`), root layout metadata, Google font loading (`next/font/google`), and Node.js API route handlers (`/api/discover`, `/api/research`). |
| **React & React DOM** | `^19.3.1` | Powers all client pages, interactive forms, context state (`ScoutIQProvider`), memoized qualification/ranking views, and batch research progress updates. |
| **TypeScript** | `strict: true` (`target: ES2017`) | Enforces static type safety across data models (`SearchBrief`, `Lead`, `Research`, `ActivityEvent`, `QualificationResult`, `QualificationBreakdownItem`), API payloads, and React components. Path alias `@/*` maps to `./src/*`. |

---

## Styling, Typography & UI Icons

| Technology | Version / Spec | Purpose in Prospectra |
| --- | --- | --- |
| **Tailwind CSS v4** | `@tailwindcss/postcss` (`^4.3.5`) | Utility classes used alongside custom CSS classes and CSS variables in `src/app/globals.css` to deliver the warm-paper editorial ledger UI (`#f7f5f0` canvas, `#fcfbf9` surface, `#b85028` accent). |
| **Google Fonts (`next/font/google`)** | `Newsreader`, `DM Sans`, `JetBrains Mono` | Display serif (`--font-display`), UI sans-serif (`--font-sans`), and monospace (`--font-mono`) typography for scores, URLs, and Markdown previews. |
| **Lucide React** | `^1.90.0` | Vector icons across navigation, metrics, empty states, loaders, arrows, and qualification cards. |

---

## Validation & Data Processing

| Technology | Version / Spec | Purpose in Prospectra |
| --- | --- | --- |
| **Zod** | `^4.6.7` | Runtime validation and coercion for incoming JSON payloads in `POST /api/discover` (`requestSchema`) and `POST /api/research` (`requestSchema`). |
| **Deterministic Scoring Engine** | `src/lib/qualification.ts` | Pure TypeScript module (`calculateQualification`) computing ICP fit, digital opportunity, evidence confidence, digital maturity, and the 11-item `scoreBreakdown` without external AI/LLM dependencies. |
| **Native CSV Serializer** | `src/lib/export-csv.ts` | Pure TypeScript browser exporter building RFC 4180-escaped, UTF-8 BOM (`\uFEFF`) CSV files via `Blob` and `URL.createObjectURL`. |

---

## Charting & Visualization

- **No external charting library is installed.**
- Progress bars (priority score bar, digital maturity bar, and breakdown category bars in `src/components/LeadQualification.tsx`, plus sidebar usage track in `src/components/layout/Sidebar.tsx`) and tabular data (`src/components/LeadRanking.tsx`) are rendered using standard HTML elements and Tailwind CSS / CSS transitions.

---

## External API Integration

| Service | Endpoints Used | Purpose in Prospectra |
| --- | --- | --- |
| **Olostep REST API** | `POST https://api.olostep.com/v1/searches` and `POST https://api.olostep.com/v1/scrapes` | Live web search for prospect discovery and Markdown page extraction + HTTP status metadata for website intelligence. |

---

## Build, Linting & Deployment Tools

| Tool | Configuration | Purpose |
| --- | --- | --- |
| **Next.js CLI** | `next dev`, `next build`, `next start` | Development server, TypeScript + Turbopack production bundler, and Node.js production server. |
| **ESLint** | `eslint.config.mjs` (`eslint-config-next/core-web-vitals`, `eslint-config-next/typescript`) | Code quality and Next.js/TypeScript lint rules. |
| **PostCSS** | `postcss.config.mjs` | Processes `@import "tailwindcss";` via `@tailwindcss/postcss`. |
