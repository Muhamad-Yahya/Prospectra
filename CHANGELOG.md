# Changelog

All notable changes to **Prospectra** are documented in this file.

## [1.0.0] — MVP Release

### Added

- **Workspace & Navigation Shell**: Persistent sidebar and topbar layout (`Sidebar`, `WorkspaceShell`) across Overview (`/`), Find Leads (`/discover`), Lead Database (`/leads`), Prospect Profiles (`/leads/[id]`), Research (`/research`), and Activity (`/activity`).
- **Prospect Discovery (`POST /api/discover`)**: Olostep Search API integration (`/v1/searches`) with Zod request validation, URL normalization/deduplication, and configurable result limits (`1–25`).
- **Website Research (`POST /api/research`)**: Olostep Scrape API integration (`/v1/scrapes`) extracting Markdown content, HTTP page status, a 1,800-character preview, and 7 regex-based digital presence signals with contextual evidence excerpts and `gapScore`.
- **Batch Research**: Sequential batch runner on `/discover` to research the next 5 unresearched leads with live progress tracking.
- **Deterministic Qualification & Score Breakdown (`src/lib/qualification.ts`)**:
  - Scoring across **ICP Fit** (`40` pts), **Digital Opportunity** (`40` pts), and **Evidence Confidence** (`20` pts).
  - Priority classification (`High`, `Medium`, `Low`) weighted 40% ICP Fit / 60% Digital Opportunity, plus independent **Digital Maturity** percentage.
  - 11-item `scoreBreakdown` (`QualificationBreakdownItem[]`) distinguishing `detected`, `gap`, `partial`, `unverified`, and `not-applicable` statuses with extracted evidence snippets.
- **Lead Database & Ranking (`LeadRanking`)**: Filterable (`All`, `High`, `Medium`, `Low`, `Pending`), searchable, and sortable ranking table.
- **CSV Export (`exportLeadsToCsv`)**: Client-side UTF-8 BOM CSV export (`prospectra-prospects-YYYY-MM-DD.csv`).
- **Activity Log & Credit Tracking**: Up to 100 persisted `ActivityEvent` records (`discovery`, `research`, `research_again`) and Olostep-reported search/research credit counters.
- **Browser Persistence**: Client-side workspace persistence via `localStorage` (`scoutiq-workspace-v1`).
- **Prospectra Branding & Documentation**: Rebranded product identity (`Prospectra — Discover. Investigate. Prioritize.`) across UI, metadata, CSV exports, and repository documentation.
