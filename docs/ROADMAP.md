# Prospectra Roadmap

> **Note:** Every item in this roadmap is **proposed** for future development and is **not** currently implemented in the `1.0.0` codebase.

---

## Short-Term (Proposed)

1. **Multi-Page Discovery & Subpage Crawling**
   - Currently `/api/research` scrapes only the single URL returned by discovery.
   - Proposed improvement: Optionally inspect common secondary pages (`/contact`, `/about`, `/menu`, `/book`) when primary homepage signals (phone, email, booking) are missing, reducing false-positive gaps.

2. **Configurable Scoring Weights & Industry Profiles**
   - Currently `src/lib/qualification.ts` hardcodes a 40/60 ICP-fit-to-opportunity split and 5 industry alias groups (`restaurant`, `hotel`, `retail`, `healthcare`, `education`).
   - Proposed improvement: Allow users to customize industry aliases, toggle booking relevance per brief, and adjust fit vs. opportunity weights from the workspace UI.

3. **Workspace Controls & Single-Lead Removal**
   - `ScoutIQContext` already exposes `clearWorkspace()`, though no UI button invokes it yet.
   - Proposed improvement: Surface a **Reset workspace** confirmation control, allow archiving/deleting individual leads, and enable saving multiple searches instead of replacing prior leads on a new discovery run.

4. **Automated Test Suite**
   - Currently `package.json` has no test runner configured.
   - Proposed improvement: Add unit tests (e.g., with Vitest) covering `calculateQualification`, `scoreBreakdown` edge cases, `exportLeadsToCsv`, and Zod/URL validation in `/api/discover` and `/api/research`.

---

## Medium-Term (Proposed)

5. **Server-Side Persistent Storage**
   - Currently all state is stored per browser in `localStorage` (`scoutiq-workspace-v1`).
   - Proposed improvement: Add a persistent database backend (such as PostgreSQL with Prisma or Drizzle) so briefs, leads, research snapshots, and activity logs survive browser changes and support multi-search history.

6. **Richer Evidence Extraction & AI-Assisted Summaries**
   - `src/lib/ai.ts` currently exists as an empty placeholder module, and all scoring is deterministic regex/keyword matching.
   - Proposed improvement: Keep deterministic scoring as the auditable baseline while optionally generating structured outreach angles or qualitative website summaries grounded strictly in scraped Markdown.

7. **Full-Table CSV & JSON Exports from Lead Database**
   - Currently **Export CSV** is only mounted on `/discover`.
   - Proposed improvement: Add export actions directly on `/leads` (respecting active filters) and optionally include individual `scoreBreakdown` columns.

8. **Rate-Limit Aware Background Research Queue**
   - Currently **Research next 5** runs sequentially in the browser tab and stops if the tab closes.
   - Proposed improvement: Queue larger batches server-side with retry/backoff handling for Olostep `429` responses and resumable status polling.

---

## Long-Term (Proposed)

9. **User Authentication & Multi-Tenant Workspaces**
   - Proposed improvement: Add authentication and workspace isolation so teams can manage separate client campaigns, user-scoped API quotas, and role-based access.

10. **Team Collaboration & CRM Integrations**
    - Proposed improvement: Shared lead notes, assignment statuses (`contacted`, `qualified`, `disqualified`), and webhook/CRM export integrations (e.g., HubSpot or Pipedrive) once server-side persistence is in place.
