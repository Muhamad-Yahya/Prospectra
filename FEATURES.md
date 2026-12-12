# Prospectra Features

This document describes every implemented feature in **Prospectra** (`1.0.0`), how it works in the codebase, where to access it in the UI, how to verify it manually, and its known limitations.

---

## 1. Prospect Discovery

- **What it does**: Queries live web search to find businesses matching a user-defined search brief and adds deduplicated business URLs to the workspace.
- **How it works**:
  - The form on `src/app/discover/page.tsx` submits a `POST /api/discover` request (`src/app/api/discover/route.ts`).
  - The API route validates input with Zod (`businessType`, `location`, `idealCustomer`, `qualificationCriteria`, `resultLimit`), constructs a targeted search prompt prioritizing official business websites over directories or articles, and calls `https://api.olostep.com/v1/searches`.
  - Returned links are filtered for valid `http:`/`https:` URLs, deduplicated by normalized URL (case-insensitive, trailing slashes stripped), and mapped to `Lead` objects.
- **How to access**: Navigate to **Find Leads** (`/discover`) in the sidebar or click **Find new prospects** from the **Overview** (`/`) page.
- **How to test**:
  1. Open `/discover`.
  2. Enter a business category (e.g., `Restaurants`) and target location (e.g., `Lahore, Pakistan`), select a result limit (`5`, `10`, `15`, or `25`), and click **Discover prospects**.
  3. Confirm that **Prospect Records** populates with discovered leads, `searchId` and `searchQuery` appear in the footer notice, and a `discovery` event is added to `/activity`.
- **Limitations**:
  - Submitting a new discovery search clears existing `leads`, `researchResults`, `searchId`, `searchCredits`, and `researchCredits` from the current workspace (`src/app/discover/page.tsx`).
  - Quality and quantity of returned websites depend on Olostep search results; directory or aggregator pages may still appear depending on the query.

---

## 2. Search Profile & Ideal Customer Profile (ICP) Configuration

- **What it does**: Captures the target customer profile used both to guide discovery queries and to evaluate ICP fit during lead qualification.
- **How it works**:
  - Stored in `SearchBrief` inside `ScoutIQContext` (`src/context/ScoutIQContext.tsx`) with defaults (`Restaurants`, `Lahore, Pakistan`, `Independent restaurants and cafes`, `Businesses with an outdated website, no website, or weak online presence.`, `10`).
  - `brief` is persisted in `localStorage` and reused across `/`, `/discover`, `/leads`, `/leads/[id]`, and `/research`.
- **How to access**: Edit fields under **01 / Define your search** on `/discover`. The active profile is also summarized on `/` (**Current search profile**) and `/leads` (**Ranked prospects**).
- **How to test**: Modify **Business category**, **Target location**, **Ideal customer**, or **Qualification criteria**, reload the browser, and confirm the edited values persist.
- **Limitations**: Changing the brief fields after research has completed recalculates qualification scores dynamically on the client, even though `leads` remain from the earlier search until a new discovery is run.

---

## 3. Website Research Using Olostep

- **What it does**: Extracts Markdown content and page metadata from a discovered business URL, either one prospect at a time or in batches of 5.
- **How it works**:
  - Calls `POST /api/research` (`src/app/api/research/route.ts`) with `{ url, title, description }`.
  - `normalizeWebsiteUrl` ensures a valid `http:` or `https:` URL with a dot in the hostname and rejects `localhost`, `.local`, and `.internal` hosts.
  - Sends `{ url_to_scrape: url, formats: ["markdown"] }` to `https://api.olostep.com/v1/scrapes` with a 90-second timeout.
  - On `/discover`, **Research next 5** (`researchNextBatch`) sequentially researches up to 5 unresearched leads and updates batch progress (`completed / total`).
  - Previously researched leads can be re-scraped using **Research again** on `/discover` or `/leads/[id]`.
- **How to access**:
  - Single prospect: **Research website** / **Research again** button in **Prospect Records** on `/discover`, or on `/leads/[id]`.
  - Batch: **Research next 5** button above **Prospect Records** on `/discover`.
- **How to test**:
  1. After running discovery, click **Research website** on one lead or **Research next 5**.
  2. Verify the button enters a loading state (`Researching...`), then displays a `Researched` badge and **View findings** button.
  3. Confirm a `research` (or `research_again` on re-run) entry appears on `/activity`.
- **Limitations**:
  - Only scrapes the single target URL (not linked subpages).
  - Pages returning empty Markdown (`!markdown.trim()`) fail with HTTP `422` and an explanatory message.

---

## 4. Digital Presence Signal Detection

- **What it does**: Inspects extracted website Markdown for seven commercial/digital-presence signals and computes a `gapScore` (`0–100`).
- **How it works** (`calculateSignals` in `src/app/api/research/route.ts`):
  - Scans the first `50,000` characters of Markdown with regular expressions for:
    1. `Phone number`
    2. `Email address`
    3. `Online booking or reservations`
    4. `Menu or product offering`
    5. `Location or address`
    6. `Social media presence`
    7. `Call to action`
  - For each matched signal, extracts a contextual excerpt (`65` characters before to `90` characters after the match).
  - Computes `gapScore = Math.round(((total - detected) / total) * 100)`.
- **How to access**: View signal lists under **Website signals** on `/discover` (**View findings**), `/research`, and `/leads/[id]`.
- **How to test**: Inspect a researched business and verify that each of the 7 signals displays either `Detected` with an excerpt or `Not detected in page`.
- **Limitations**:
  - Detection is pattern-based on extracted text only; phone numbers inside images, interactive booking iframes, or footer links on separate subpages may not be matched.

---

## 5. Evidence-Backed Website Analysis & Previews

- **What it does**: Displays raw evidence alongside interpretation disclaimers so users can verify why a signal or score was assigned.
- **How it works**:
  - Stores a truncated Markdown preview (`markdown.slice(0, 1800)`) and `contentLength` (`markdown.length`) on `Research`.
  - `extractEvidence` in `src/lib/qualification.ts` locates matched industry, location, and ideal-customer keywords inside `research.preview` (`-65` to `+100` chars) for the qualification breakdown.
  - Displays the API-returned `interpretation` note and `researchedAt` timestamp.
- **How to access**: Scroll to **Extracted page preview** / **Extracted website content** on `/discover`, `/research`, or `/leads/[id]`.
- **How to test**: Open any researched prospect and check that the monospace `<pre>` block renders the extracted Markdown preview and timestamp.
- **Limitations**: `research.preview` is capped at 1,800 characters, so ICP keywords that appear deeper in the page (beyond character 1,800) may still count toward `fitScore` (via `evidence`) or signal extraction (up to 50,000 chars) while returning `null` for `extractEvidence` snippet extraction in `scoreBreakdown`.

---

## 6. Lead Qualification & 11-Item Score Breakdown

- **What it does**: Evaluates every researched prospect across **ICP Fit** (`40` pts), **Digital Opportunity** (`40` pts), and **Evidence Confidence** (`20` pts), plus a separate **Digital Maturity** percentage and 11 granular breakdown items.
- **How it works** (`calculateQualification` in `src/lib/qualification.ts`, rendered by `src/components/LeadQualification.tsx`):
  - **ICP Fit (`0–40`)**:
    - Industry relevance (`20` pts): `>= 2` matched industry keywords/aliases = `20`, `1` match = `14`, `0` = `0`.
    - Location match (`10` pts): exact normalized phrase match of `location` in combined lead + research text = `10`.
    - Ideal customer match (`10` pts): `>= 2` non-stop-word keyword matches = `10`, `1` match = `5`, `0` = `0`.
  - **Digital Opportunity (`0–40`)**:
    - Contact accessibility (`10` pts): missing both phone & email = `10`; missing phone only = `3`; missing email only = `1`; both present = `0`.
    - Online booking (`8` pts): applies when `businessType` matches `/restaurant|cafe|hotel|healthcare|clinic|salon|spa/`; missing booking signal = `8`, otherwise `0` (`not-applicable` when business type does not match).
    - Menu / product offering (`7` pts): missing = `7`.
    - Address visibility (`5` pts): missing = `5`.
    - Social media presence (`4` pts): missing = `4`.
    - Call to action (`6` pts): missing = `6`.
    - Distinguishes a checked-and-missing signal (`found: false` -> `gap` status) from a missing signal record (`undefined` -> `unverified`, `0` opportunity points).
  - **Evidence Confidence (`0–20`)**:
    - Website response (`10` pts): `200 <= pageStatus < 300` earns `10`.
    - Extracted content (`10` pts): `>= 2000` chars = `10`; `>= 500` chars = `5`; `< 500` chars = `0`.
  - **Digital Maturity (`0–100%`)**: `Math.round((detectedSignals / totalSignals) * 100)`.
  - **Additional Qualification Criteria**: Checks `qualificationCriteria` keywords against evidence and appends a note to `reasons` (`>= 2` keyword matches) or `limitations` (`< 2`).
- **How to access**: Rendered automatically below research details on `/discover` (when viewing findings), `/research`, and `/leads/[id]`.
- **How to test**: Inspect the **Lead qualification** card for a researched lead and verify the 3 numbered breakdown groups (`01 CUSTOMER MATCH`, `02 GROWTH POTENTIAL`, `03 RESEARCH QUALITY`) sum to `fitScore`, `opportunityScore`, and `confidenceScore`.
- **Limitations**: Deterministic keyword/signal rules cannot assess visual design quality, brand reputation, or unscraped subpages.

---

## 7. Lead Scoring and Prioritization

- **What it does**: Converts ICP fit and digital opportunity into a single `0–100` `priorityScore` and priority tier (`High`, `Medium`, `Low`) without letting scrape confidence inflate priority.
- **How it works** (`src/lib/qualification.ts`):
  - `priorityScore = Math.round((fitScore / 40) * 40 + (opportunityScore / 40) * 60)`
  - `High`: `priorityScore >= 70`
  - `Medium`: `40 <= priorityScore < 70`
  - `Low`: `priorityScore < 40`
- **How to access**: Shown as a badge and progress bar in `LeadQualification` and as table columns in `LeadRanking` (`/leads` and `/discover`).
- **How to test**: Compare two researched leads with different gap/fit scores and verify `High` / `Medium` / `Low` tier thresholds and sorting order.
- **Limitations**: Weighting is fixed at 40% ICP fit and 60% digital opportunity in `src/lib/qualification.ts`.

---

## 8. Lead Database and Filtering

- **What it does**: Provides a unified table of all discovered prospects with priority summary counts, status filtering, text search, and score sorting.
- **How it works** (`src/components/LeadRanking.tsx` used in `src/app/leads/page.tsx` and `src/app/discover/page.tsx`):
  - Unresearched leads receive `score: -1` (`Pending`) and always sort after researched leads.
  - Supports filter chips (`All`, `High`, `Medium`, `Low`, `Pending`), search by business title or URL, and toggleable ascending/descending score sort (`Highest score first` / `Lowest score first`).
- **How to access**: Open **Lead Database** (`/leads`) from the sidebar or expand **Lead Ranking** on `/discover`.
- **How to test**: Filter by `High` or `Pending`, type a domain fragment into **Find a business...**, and toggle the sort order button in the table footer.
- **Limitations**: Clicking **View findings** on `/leads` navigates to `/leads/[id]`, whereas on `/discover` it scrolls to `#research-findings` for that lead; pending leads have the action disabled (`Research first`).

---

## 9. Individual Prospect Profiles

- **What it does**: Dedicated detail page for a single lead showing its business metadata, live website link, research status, and full investigation/qualification output.
- **How it works**: Dynamic route `src/app/leads/[id]/page.tsx` reads `params.id` (decoded/matched against `leads` in `ScoutIQContext`), renders business overview and research controls, and embeds `LeadQualification`.
- **How to access**: Click **View findings** on any researched row in `/leads`.
- **How to test**: Open `/leads`, click **View findings** on a researched business, and verify `/leads/<id>` displays its overview, signals, preview, and qualification breakdown. Also test **Research again** or an invalid ID (renders **Prospect not found** empty state).
- **Limitations**: Because lead data lives in browser `localStorage`, opening `/leads/[id]` in a clean browser without workspace data shows **Prospect not found**.

---

## 10. Research Findings Library

- **What it does**: Lets users switch across all researched businesses in one split workflow without leaving the research view.
- **How it works**: `src/app/research/page.tsx` filters `leads` to those present in `researchResults`, displays aggregate totals (**Research records**, **Signals detected**, **Signals checked**), and renders a selectable business list paired with full evidence and `LeadQualification`.
- **How to access**: Click **Research** (`/research`) in the sidebar or **View research** from the **Recent findings** section on `/`.
- **How to test**: Research 2+ leads, open `/research`, click between businesses in **Select a business**, and verify metrics, signals, preview, and qualification update immediately.
- **Limitations**: Unresearched leads do not appear on `/research`.

---

## 11. Activity History

- **What it does**: Maintains a chronological audit trail of workspace discovery and research operations.
- **How it works**:
  - `addActivity` in `src/context/ScoutIQContext.tsx` prepends `{ id, type, title, description, timestamp }` (`"discovery" | "research" | "research_again"`) and caps the stored array at `100` entries.
  - `src/app/activity/page.tsx` summarizes counts (**Total events**, **Lead discoveries**, **First-time research**, **Repeated research**) and renders the timeline.
- **How to access**: Click **Activity** (`/activity`) in the sidebar.
- **How to test**: Run a discovery search, research a website, research it a second time, and verify all three event badges (`Discovery`, `Research`, `Re-research`) appear in `/activity`.
- **Limitations**: Capped at the 100 most recent events and stored per browser in `localStorage`.

---

## 12. CSV Export

- **What it does**: Exports all discovered leads (both researched and pending) and their qualification scores into a downloadable `.csv` file.
- **How it works** (`exportLeadsToCsv` in `src/lib/export-csv.ts`):
  - Escapes cell values, prefixes UTF-8 BOM (`\uFEFF`) for Excel compatibility, builds a `Blob`, and triggers download as `prospectra-prospects-YYYY-MM-DD.csv`.
  - Columns: `Business`, `Website`, `Location`, `Priority`, `Qualification Score`, `ICP Fit Score`, `Digital Opportunity Score`, `Evidence Confidence`, `Digital Maturity`, `Detected Signals`, `Total Signals`, `Missing Signals`, `Page Status`, `Research Status`.
  - Note: CSV `Digital Maturity` is computed as `100 - research.gapScore` when `gapScore` is present.
- **How to access**: Click **Export CSV** on `/discover` (visible once at least 1 lead is discovered).
- **How to test**: Discover leads, research at least one, click **Export CSV**, and verify the downloaded file opens cleanly with both `Researched` and `Pending` rows.
- **Limitations**: Exports only the current workspace's `leads` and does not include the `scoreBreakdown` array or raw `preview` text.

---

## 13. Credit Tracking

- **What it does**: Displays Olostep-reported credit consumption for the most recent search and cumulative website research in the current workspace.
- **How it works**:
  - `/api/discover` returns `creditsConsumed` (`data.credits_consumed ?? null`), stored in `searchCredits`.
  - `/api/research` returns `creditsConsumed`, added cumulatively to `researchCredits`.
  - Displayed in the **Sidebar** usage panel (`src/components/layout/Sidebar.tsx`), on `/` (**Current search profile**), and on `/discover` (**Research credits** metric card).
- **How to access**: Visible at all times in the left sidebar and on `/` and `/discover`.
- **How to test**: Run a search and a scrape, then verify the numbers in the sidebar update whenever Olostep includes `credits_consumed` in its response.
- **Limitations**: Relies on `credits_consumed` returned by Olostep per request; starting a new search resets `searchCredits` to `null` and `researchCredits` to `0` (`src/app/discover/page.tsx`). Note that the `.usage-fill` bar inside `.usage-track` in `Sidebar.tsx` currently stays at CSS `width: 0%` because Olostep does not return a total account credit quota.

---

## 14. LocalStorage Workspace Persistence

- **What it does**: Preserves search brief, discovered leads, research results, credit counters, and activity events across page reloads.
- **How it works**:
  - `ScoutIQProvider` (`src/context/ScoutIQContext.tsx`) loads JSON from `localStorage` key `scoutiq-workspace-v1` (schema `version: 1`) on mount, sets `isHydrated = true`, and saves updates on state changes.
  - Key `scoutiq-workspace-v1` is intentionally retained so existing saved workspaces remain compatible after the Prospectra rebrand.
- **How to access**: Automatic across all pages; hydration loading guards appear on `/discover`, `/leads`, `/leads/[id]`, `/research`, and `/activity`.
- **How to test**: Run a discovery and research operation, refresh the browser (`F5`), and verify all leads, findings, credits, and activity events remain intact.
- **Limitations**: Tied to a single browser origin; clearing browser site data removes the workspace.
