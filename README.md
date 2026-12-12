# Prospectra

**Discover. Investigate. Prioritize.**

Prospectra is an Olostep-powered **B2B Prospect Intelligence Platform** built with Next.js. It helps teams discover real B2B prospects from an ideal customer profile, extract and inspect website content, detect digital presence signals, and prioritize leads using deterministic, evidence-backed qualification scoring.

---

## Documentation Index

- **[Features Guide](FEATURES.md)** — Detailed breakdown of every implemented capability, how it works, and how to test it.
- **[Changelog](CHANGELOG.md)** — Release notes for the current `1.0.0` MVP release.
- **[Architecture](docs/ARCHITECTURE.md)** — Application architecture, state management, data flow, and qualification pipeline.
- **[API Reference](docs/API.md)** — Request/response schemas, Olostep integration, error handling, and credit reporting for all API routes.
- **[Tech Stack](docs/TECH_STACK.md)** — Frameworks, dependencies, styling, and tooling used in the codebase.
- **[Setup Guide](docs/SETUP.md)** — Step-by-step local installation, environment variables, build commands, and troubleshooting.
- **[User Guide](docs/USER_GUIDE.md)** — Practical walkthrough of all workspace pages and scoring views.
- **[Data Model](docs/DATA_MODEL.md)** — TypeScript interfaces, breakdown models, and LocalStorage persistence schema.
- **[Roadmap](docs/ROADMAP.md)** — Proposed short-, medium-, and long-term enhancements.
- **[Contributing](docs/CONTRIBUTING.md)** — Development conventions, build verification, and PR workflow.

---

## Problem Statement

B2B outbound teams, agencies, and local-service consultants often spend hours manually searching for businesses, opening individual websites, checking basic conversion and contact channels, and trying to document why one prospect is a stronger fit than another. Spreadsheets quickly lose track of which website evidence justified a priority score.

## Solution

Prospectra combines live web discovery and single-page website extraction via the **Olostep API** with a deterministic scoring engine:

1. **Discover** — Describe a business category, target location, ideal customer profile, and qualification criteria. Prospectra queries Olostep Search and deduplicates returned business URLs.
2. **Investigate** — Scrape individual prospect websites (or batches of 5) via Olostep Scrapes to extract Markdown content and inspect seven homepage-level digital presence signals with verbatim text excerpts.
3. **Prioritize** — Score each researched prospect out of 100 across **ICP Fit** (40 pts) and **Digital Opportunity** (40 pts, weighted to 60% of priority score), alongside an independent **Evidence Confidence** score (20 pts) and an 11-item **Qualification Breakdown**.

---

## Key Features

- **ICP-Driven Prospect Discovery** (`/discover`) — Configurable search brief (`businessType`, `location`, `idealCustomer`, `qualificationCriteria`, `resultLimit` from 1–25).
- **Single & Batch Website Research** — Research prospects one by one or in batches of 5, with re-research support (`Research again`).
- **7-Signal Digital Presence Detection** — Checks for phone number, email address, online booking/reservations, menu/product offering, location/address, social media presence, and call to action, returning contextual excerpts.
- **Deterministic Lead Qualification** — Calculates `priorityScore` (`0–100`), `priority` (`High` / `Medium` / `Low`), `fitScore` (`0–40`), `opportunityScore` (`0–40`), `confidenceScore` (`0–20`), `digitalMaturityScore` (`0–100%`), and an 11-item `scoreBreakdown`.
- **Lead Database & Ranking Table** (`/leads`, `/leads/[id]`) — Filter by priority (`All`, `High`, `Medium`, `Low`, `Pending`), search by name or URL, sort ascending/descending, and inspect individual prospect profiles.
- **Evidence Library** (`/research`) — Dedicated view for switching between researched websites, inspecting signal excerpts, and reviewing extracted Markdown previews.
- **Activity Log** (`/activity`) — Persisted timeline (up to 100 recent events) tracking discovery, first-time research, and repeated research operations.
- **CSV Export** — Client-side UTF-8 BOM CSV export (`prospectra-prospects-YYYY-MM-DD.csv`) containing scores, signal counts, missing signals, HTTP status, and research status.
- **Credit & LocalStorage Persistence** — Tracks Olostep-reported search and research credits and persists workspace state in browser `localStorage`.

---

## Screenshots

> Screenshot placeholders — capture images from a running local instance (`npm run dev`) and place them under `public/` or `docs/assets/` if desired.

| View | Description | Placeholder |
| --- | --- | --- |
| **Overview** (`/`) | Workspace metrics, quick actions, active search profile, and recent findings | `<!-- ![Overview](docs/assets/overview.png) -->` |
| **Find Leads** (`/discover`) | ICP search form, batch research controls, lead ranking, and prospect records | `<!-- ![Find Leads](docs/assets/discover.png) -->` |
| **Lead Database** (`/leads`) | Filterable and sortable ranking table across discovered and pending leads | `<!-- ![Lead Database](docs/assets/leads.png) -->` |
| **Prospect Profile** (`/leads/[id]`) | Signal evidence, Markdown preview, and 11-item qualification breakdown | `<!-- ![Prospect Profile](docs/assets/lead-detail.png) -->` |

---

## Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Framework | Next.js `16.5.1` (App Router, Turbopack) | Pages, layout, and Node.js API route handlers |
| UI Library | React `19.3.1` | Interactive client components and workspace state |
| Language | TypeScript `5` (`strict: true`) | Static typing across context, API routes, and qualification logic |
| Styling | Tailwind CSS v4 (`@tailwindcss/postcss`) + CSS custom properties | Editorial warm-paper layout and component styling |
| Icons | `lucide-react` `^1.90.0` | Interface iconography |
| Validation | `zod` `^4.6.7` | Runtime request validation in `/api/discover` and `/api/research` |
| Web Intelligence | Olostep REST API (`/v1/searches`, `/v1/scrapes`) | Live web search and Markdown website scraping |

---

## How the Application Works

1. **Client State Hydration**: `ScoutIQProvider` in `src/context/ScoutIQContext.tsx` restores persisted workspace data from `localStorage` under `scoutiq-workspace-v1`.
2. **Discovery (`POST /api/discover`)**: Validated search parameters are assembled into a natural-language search query and sent to `https://api.olostep.com/v1/searches`. Valid HTTP(S) links are deduplicated and stored as `Lead` records.
3. **Website Research (`POST /api/research`)**: A prospect URL is normalized (HTTPS added if missing, local/internal hosts blocked) and scraped via `https://api.olostep.com/v1/scrapes` (`formats: ["markdown"]`). Up to 50,000 characters of Markdown are scanned with regular expressions to extract 7 signals and compute `gapScore`.
4. **Qualification (`calculateQualification`)**: Runs client-side in `src/lib/qualification.ts`, combining the search brief, lead metadata, and scraped research to produce priority tiers, category scores, strengths/opportunities/limitations, and the 11-item `scoreBreakdown`.

---

## Installation and Setup

### Prerequisites

- Node.js `18.18+` or `20+` (compatible with Next.js 16)
- `npm`
- An Olostep API key

### Steps

```bash
# 1. Clone the repository and enter the project directory
cd scoutiq

# 2. Install dependencies
npm install

# 3. Create .env.local with your Olostep API key
echo "OLOSTEP_API_KEY=your_olostep_api_key_here" > .env.local

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. See [docs/SETUP.md](docs/SETUP.md) for detailed troubleshooting.

---

## Environment Variables

| Variable | Required | Scope | Description |
| --- | --- | --- | --- |
| `OLOSTEP_API_KEY` | Yes | Server-side only (`.env.local`) | Bearer token sent by `/api/discover` and `/api/research` to `https://api.olostep.com/v1/*` |

Never expose `OLOSTEP_API_KEY` with a `NEXT_PUBLIC_` prefix or commit `.env.local` to version control (`.gitignore` ignores `.env*`).

---

## Development Commands

| Command | Script | Purpose |
| --- | --- | --- |
| `npm run dev` | `next dev` | Start local development server with hot reload |
| `npm run build` | `next build` | Compile TypeScript and build production bundle |
| `npm run start` | `next start` | Serve the production build |
| `npm run lint` | `eslint` | Run ESLint across the project |

---

## Project Structure

```text
scoutiq/
├── docs/
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── CONTRIBUTING.md
│   ├── DATA_MODEL.md
│   ├── ROADMAP.md
│   ├── SETUP.md
│   ├── TECH_STACK.md
│   └── USER_GUIDE.md
├── public/
├── src/
│   ├── app/
│   │   ├── activity/page.tsx        # Activity timeline page
│   │   ├── api/
│   │   │   ├── discover/route.ts    # POST /api/discover (Olostep search)
│   │   │   └── research/route.ts    # POST /api/research (Olostep scrape + signal extraction)
│   │   ├── discover/page.tsx        # Find Leads workspace page
│   │   ├── leads/
│   │   │   ├── page.tsx             # Lead Database & ranking page
│   │   │   └── [id]/page.tsx        # Individual Prospect Profile page
│   │   ├── research/page.tsx        # Evidence Library / Research page
│   │   ├── globals.css              # Design tokens and editorial styles
│   │   ├── layout.tsx               # Root layout, Google Fonts, metadata, Provider
│   │   └── page.tsx                 # Overview dashboard page
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx          # Brand wordmark, navigation, credit usage panel
│   │   │   └── WorkspaceShell.tsx   # Shared shell with topbar and Olostep status indicator
│   │   ├── LeadQualification.tsx    # Qualification metrics, 3-category breakdown, explanations
│   │   └── LeadRanking.tsx          # Filterable, searchable, sortable prospect ranking table
│   ├── context/
│   │   └── ScoutIQContext.tsx       # React Context + localStorage persistence
│   └── lib/
│       ├── export-csv.ts            # Browser CSV generation and download
│       └── qualification.ts         # Deterministic qualification & score breakdown engine
├── CHANGELOG.md
├── FEATURES.md
├── package.json
└── README.md
```

---

## API Overview

| Method | Endpoint | Upstream Service | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/discover` | `https://api.olostep.com/v1/searches` | Discover candidate B2B websites from a search brief |
| `POST` | `/api/research` | `https://api.olostep.com/v1/scrapes` | Scrape Markdown content, extract 7 signals, and compute `gapScore` |

See [docs/API.md](docs/API.md) for complete request validation rules, JSON schemas, and status codes.

---

## Deployment

Prospectra is a standard Next.js 16 App Router application using Node.js runtime API routes (`export const runtime = "nodejs"`).

1. Deploy to a Node-capable Next.js host (such as Vercel or a Node server running `npm run build` followed by `npm run start`).
2. Configure `OLOSTEP_API_KEY` in your hosting provider's environment variables.
3. No external database is required; workspace state is stored per browser in `localStorage`.

---

## Current Limitations

- **Single-page scraping only**: Research inspects the discovered URL returned by search (typically the homepage) and scans the first 50,000 characters of Markdown, storing a 1,800-character preview.
- **Regex-based signal detection**: Signals are matched via deterministic regular expressions and may miss information presented in images, embedded PDFs, JavaScript widgets, or secondary pages (e.g., `/contact`, `/book`).
- **Browser-local persistence**: Workspace data lives in `localStorage` (`scoutiq-workspace-v1`), so data is not synced across browsers, devices, or team members.
- **Starting a new discovery clears prior search results**: Submitting a new search on `/discover` resets `leads`, `researchResults`, `searchId`, `searchCredits`, and `researchCredits` in the current workspace while keeping the `activity` log.
- **No automated test suite**: Verification currently relies on `npm run build` (TypeScript + production bundling) and manual inspection.

---

## Future Improvements

Proposed enhancements are documented in [docs/ROADMAP.md](docs/ROADMAP.md), including server-side database persistence, multi-page crawling (`/contact`, `/menu`, `/about`), customizable scoring weights, and multi-user authentication.

---

## License

No license file has been specified in this repository. All rights are reserved by the project owner unless a `LICENSE` file is added.
