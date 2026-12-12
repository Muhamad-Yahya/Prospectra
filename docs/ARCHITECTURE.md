# Prospectra Architecture

This document explains the technical architecture of **Prospectra**, including its Next.js App Router structure, server-side Olostep API proxy routes, React Context state management, LocalStorage persistence, deterministic qualification pipeline, and CSV export flow.

---

## High-Level System Architecture

Prospectra uses a **Next.js App Router** architecture with client-rendered workspace pages backed by two stateless Node.js API route handlers (`POST /api/discover` and `POST /api/research`). All persistent application state is stored in the browser via `localStorage`, while `OLOSTEP_API_KEY` remains strictly server-side inside Next.js API routes.

```mermaid
flowchart TD
    Browser["Browser Client (React 19 + Next.js App Router)"]
    Context["ScoutIQProvider (React Context + localStorage)"]
    Qual["Qualification Engine (src/lib/qualification.ts)"]
    CSV["CSV Exporter (src/lib/export-csv.ts)"]
    DiscoverAPI["POST /api/discover (Node.js Runtime)"]
    ResearchAPI["POST /api/research (Node.js Runtime)"]
    OlostepSearch["Olostep Search API (/v1/searches)"]
    OlostepScrape["Olostep Scrape API (/v1/scrapes)"]

    Browser <--> Context
    Browser --> Qual
    Browser --> CSV
    Browser -->|"Search brief"| DiscoverAPI
    Browser -->|"Lead URL + metadata"| ResearchAPI
    DiscoverAPI -->|"Bearer OLOSTEP_API_KEY"| OlostepSearch
    ResearchAPI -->|"Bearer OLOSTEP_API_KEY"| OlostepScrape
```

---

## Frontend Structure

### App Router Pages (`src/app/`)

All user-facing routes live under `src/app/` and are wrapped by `RootLayout` (`src/app/layout.tsx`):

| Route | File | Role |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | **Overview** — Workspace metrics, quick navigation cards, active search profile, recent research log |
| `/discover` | `src/app/discover/page.tsx` | **Find Leads** — Search brief form, discovery trigger, batch research runner (5 at a time), ranking toggle, prospect records, findings panel, CSV export |
| `/leads` | `src/app/leads/page.tsx` | **Lead Database** — Aggregate lead counters and full `LeadRanking` table linking to `/leads/[id]` |
| `/leads/[id]` | `src/app/leads/[id]/page.tsx` | **Prospect Profile** — Individual lead metadata, research/re-research button, signal list, Markdown preview, and `LeadQualification` |
| `/research` | `src/app/research/page.tsx` | **Research** — Evidence library listing researched leads and displaying signals, Markdown preview, and `LeadQualification` |
| `/activity` | `src/app/activity/page.tsx` | **Activity** — Summary counts and chronological log of up to 100 discovery/research operations |

### Layout & Shared Components (`src/components/`)

- `src/components/layout/Sidebar.tsx` — Persistent left navigation rail (`Overview`, `Find Leads`, `Lead Database`, `Research`, `Activity`), Prospectra wordmark, and Olostep credit usage panel (`searchCredits`, `researchCredits`).
- `src/components/layout/WorkspaceShell.tsx` — Shared wrapper rendering `<Sidebar />`, topbar breadcrumb (`Workspace / {title}`), Olostep connection badge, and `.workspace` content container (used by `/leads`, `/leads/[id]`, `/research`, `/activity`; `/` and `/discover` render `Sidebar` and `.topbar` directly).
- `src/components/LeadRanking.tsx` — Client-side ranking table computing `calculateQualification` per researched lead, providing priority filtering (`All`, `High`, `Medium`, `Low`, `Pending`), text search, and ascending/descending sort.
- `src/components/LeadQualification.tsx` — Renders qualification header badge, 4 summary metrics, priority progress bar, digital maturity bar, 3-section `scoreBreakdown` (`01 CUSTOMER MATCH`, `02 GROWTH POTENTIAL`, `03 RESEARCH QUALITY`), strengths/opportunities, verification notes, and scoring explanation.

---

## Backend / API Architecture

Both API routes run on the Next.js Node.js runtime (`export const runtime = "nodejs"`):

1. **`src/app/api/discover/route.ts`**:
   - Validates request payload using `zod` (`requestSchema`).
   - Builds a structured natural-language prompt from `businessType`, `location`, `idealCustomer`, and `qualificationCriteria`.
   - Calls `https://api.olostep.com/v1/searches` with a 60-second timeout (`AbortSignal.timeout(60000)` and `cache: "no-store"`).
   - Filters valid `http:`/`https:` URLs, deduplicates normalized URLs, and maps links into `Lead` objects.
2. **`src/app/api/research/route.ts`**:
   - Validates `{ url, title, description }` using `zod`.
   - Normalizes the URL via `normalizeWebsiteUrl` and blocks `localhost`, `.local`, `.internal`, or hostnames without a `.`.
   - Calls `https://api.olostep.com/v1/scrapes` requesting `formats: ["markdown"]` with a 90-second timeout.
   - Runs `calculateSignals` across up to 50,000 characters of Markdown and computes `gapScore`.

> Note: `src/lib/olostep.ts` and `src/lib/ai.ts` currently exist as empty files in the repository and are not imported anywhere. All Olostep API calls are implemented directly inside `src/app/api/discover/route.ts` and `src/app/api/research/route.ts`.

---

## Context & State Management

State is centralized in `src/context/ScoutIQContext.tsx` (`ScoutIQProvider`, consumed via `useScoutIQ()`), mounted in `src/app/layout.tsx`:

- **`brief`**: Current `SearchBrief` inputs.
- **`leads`**: Array of discovered `Lead` items from the latest search.
- **`researchResults`**: Map (`Record<string, Research>`) keyed by `lead.id`.
- **`searchId` & `searchQuery`**: Metadata from the latest Olostep search.
- **`searchCredits` & `researchCredits`**: Olostep-reported credit consumption counters.
- **`activity`**: Array of up to 100 `ActivityEvent` records (`"discovery" | "research" | "research_again"`).
- **`isHydrated`**: Prevents premature overwrite of `localStorage` before client hydration completes.

---

## LocalStorage Persistence

`ScoutIQProvider` reads and writes JSON under `STORAGE_KEY = "scoutiq-workspace-v1"` (kept unchanged from the original name to preserve existing user workspaces):

1. On initial mount (`useEffect`), reads `localStorage.getItem("scoutiq-workspace-v1")`.
2. If `data.version === 1`, restores `brief`, `leads`, `researchResults`, `searchId`, `searchQuery`, `searchCredits`, `researchCredits`, and `activity`.
3. Sets `isHydrated = true` in `finally`.
4. Subsequent state changes trigger a save `useEffect` (guarded by `if (!isHydrated) return;`) serializing `{ version: 1, ... }` back to `localStorage`.

---

## Research and Qualification Pipeline

Qualification runs deterministically in the browser (`calculateQualification` in `src/lib/qualification.ts`) whenever `LeadQualification` or `LeadRanking` renders, or when `/discover` prepares data for CSV export.

```mermaid
flowchart LR
    Input["QualificationInput (lead + research + brief)"] --> Fit["1-3. ICP Fit (40 pts): Industry (20), Location (10), Ideal Customer (10)"]
    Input --> Opp["4. Digital Opportunity (40 pts): Contact (10), Booking (8), Offering (7), Address (5), Social (4), CTA (6)"]
    Input --> Conf["5. Evidence Confidence (20 pts): HTTP 2xx (10), Content Length (10)"]
    Input --> Mat["6. Digital Maturity (%): detectedSignals / totalSignals"]
    Fit --> Priority["Priority Score: round((fitScore/40)*40 + (opportunityScore/40)*60)"]
    Opp --> Priority
    Fit --> Breakdown["11-Item scoreBreakdown + Evidence Snippets"]
    Opp --> Breakdown
    Conf --> Breakdown
    Priority --> Result["QualificationResult"]
    Mat --> Result
    Breakdown --> Result
```

### Key Scoring Rules

- **Priority Separation**: `priorityScore` depends only on **ICP Fit** (40% weight) and **Digital Opportunity** (60% weight). `confidenceScore` (`0–20`) is reported independently so low-content scrapes do not inflate or depress priority rankings.
- **Unverified vs. Gap Distinction**:
  - If a signal record is present with `found: false`, it is marked `gap` and awards opportunity points.
  - If a signal record is missing from `research.signals`, it is marked `unverified` and awards `0` opportunity points.
- **Conditional Booking Rule**: Online booking (`8` pts) awards gap points only when normalized `businessType` matches `/restaurant|cafe|hotel|healthcare|clinic|salon|spa/`. Otherwise its breakdown status is `not-applicable`.

---

## CSV Export Flow

`exportLeadsToCsv` (`src/lib/export-csv.ts`) runs entirely in the browser from `/discover`:

1. Combines `leads`, `researchResults`, `qualifications` (computed on `/discover`), and `brief.location`.
2. Builds 14 columns per lead, escaping quotes per RFC 4180 (`escapeCsv`).
3. Prepends UTF-8 BOM (`\uFEFF`) and creates a `text/csv;charset=utf-8;` `Blob`.
4. Downloads `prospectra-prospects-YYYY-MM-DD.csv` via a temporary `<a>` element and revokes the object URL.
