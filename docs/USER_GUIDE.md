# Prospectra User Guide

This manual walks through every workflow in **Prospectra**, using the actual navigation pages, labels, and scoring indicators in the application.

---

## Navigation Overview

The left sidebar provides five workspace sections plus a live **Credit Usage** panel:

1. **Overview** (`/`) — Workspace metrics, quick-launch cards, active search profile, and recent research log.
2. **Find Leads** (`/discover`) — Search brief configuration, prospect discovery, single/batch website research, inline ranking, and CSV export.
3. **Lead Database** (`/leads`) — Full ranking table with priority filters, business search, and links to individual prospect profiles.
4. **Research** (`/research`) — Evidence library for inspecting researched websites, signal excerpts, Markdown previews, and qualification breakdowns.
5. **Activity** (`/activity`) — Timeline of discovery and research operations stored in your browser.

---

## 1. Dashboard Overview (`/`)

The **Overview** page shows four summary cards:
- **Discovered prospects** — Total businesses currently in your workspace.
- **Websites researched** — Count of prospects with completed research data.
- **Awaiting research** — Discovered prospects that have not been scraped yet.
- **Average digital gap** — Mean `gapScore` across all researched websites.

Use the **Continue your prospecting** cards to jump directly to **Find new prospects** (`/discover`), **Open lead database** (`/leads`), or **Review research** (`/research`). The **Current search profile** card on the right summarizes your active `businessType`, `idealCustomer`, `location`, and reported Olostep credits.

---

## 2. Configuring a Prospect Search & Discovering Leads (`/discover`)

1. Open **Find Leads** (`/discover`) from the sidebar.
2. Under **01 / Define your search**, fill in your **Ideal customer profile**:
   - **Business category** (required, 2–100 chars): e.g., `Restaurants`, `Healthcare clinics`, `Hotels`.
   - **Target location** (required, 2–120 chars): e.g., `Lahore, Pakistan`.
   - **Ideal customer** (optional, max 300 chars): e.g., `Independent restaurants and cafes`.
   - **Qualification criteria** (optional, max 500 chars): Notes on what you want to check.
   - **Maximum results**: Choose `5`, `10`, `15`, or `25` results.
3. Click **Discover prospects**.

> **Important:** Starting a new discovery search clears the previous search's leads, research findings, and credit counters in the current workspace while keeping your **Activity** log.

Once complete, **Prospect Records** opens automatically with each discovered business title, external website URL, and description snippet.

---

## 3. Researching Websites (`/discover` and `/leads/[id]`)

You can investigate discovered businesses in two ways:

- **Single website**: Click **Research website** on any record under **Prospect Records** (or on a lead's detail page at `/leads/[id]`).
- **Batch of 5**: Click **Research next 5** in the **Website research** toolbar on `/discover`. Prospectra processes up to 5 unresearched leads sequentially and displays `Processing X of Y...`.

To refresh an existing record later, click **Research again** on `/discover` or `/leads/[id]`.

---

## 4. Understanding Detected Signals

For every scraped page, Prospectra checks up to 50,000 characters of extracted Markdown for **seven digital presence signals**:

| Signal | What Prospectra Looks For |
| --- | --- |
| **Phone number** | Standard phone number patterns |
| **Email address** | Email addresses (`name@domain.tld`) |
| **Online booking or reservations** | Phrases like `book a table`, `book now`, `reservations`, `online booking` |
| **Menu or product offering** | Phrases like `menu`, `our dishes`, `our products`, `services offered` |
| **Location or address** | Phrases like `address`, `located at`, `visit us`, `find us`, `directions` |
| **Social media presence** | Mentions of `instagram`, `facebook`, `tiktok`, `youtube`, `linkedin` |
| **Call to action** | Phrases like `contact us`, `get in touch`, `order online`, `call us`, `enquire now`, `request a quote` |

Each signal shows either **Detected** (with a verbatim snippet from the page) or **Not detected in page**.

- **Digital presence gap (`gapScore`)**: Percentage of the 7 signals **not** detected on the scraped page. A higher gap score indicates more missing website conversion/contact signals.
- **Scope note**: A missing signal means it was not detected in the single scraped page's Markdown; it does not prove the business lacks that feature on another subpage or inside an image/widget.

---

## 5. Interpreting Qualification and Priority

Below the website signals on `/discover`, `/research`, and `/leads/[id]`, the **Lead qualification** section evaluates each prospect across three dimensions:

1. **01 Customer Match — ICP Fit (`0–40` pts)**
   - **Industry relevance** (`20` pts)
   - **Location match** (`10` pts)
   - **Ideal customer match** (`10` pts)
2. **02 Growth Potential — Digital Opportunity (`0–40` pts)**
   - **Contact accessibility** (`10` pts: missing both phone & email = `10`; missing phone = `3`; missing email = `1`)
   - **Online booking** (`8` pts: evaluated for restaurants, cafes, hotels, healthcare, clinics, salons, and spas; `Not applicable` for other industries)
   - **Menu / product offering** (`7` pts)
   - **Address visibility** (`5` pts)
   - **Social media presence** (`4` pts)
   - **Call to action** (`6` pts)
3. **03 Research Quality — Evidence Confidence (`0–20` pts)**
   - **Website response** (`10` pts for HTTP `2xx`)
   - **Extracted content** (`10` pts for `>= 2,000` chars; `5` pts for `500–1,999` chars; `0` pts below `500` chars)

### Priority Score & Tiers

- **Priority score (`0–100`)**: Calculated as `round((fitScore / 40) * 40 + (opportunityScore / 40) * 60)`.
  - **High priority**: `70–100`
  - **Medium priority**: `40–69`
  - **Low priority**: `0–39`
- **Evidence confidence** is intentionally excluded from `priorityScore` so sparse scrapes do not distort priority rankings.
- **Status badges in breakdown rows**:
  - **Detected**: Confirmed in page content or HTTP metadata.
  - **Gap**: Signal was checked and absent on the scraped page (earns opportunity points).
  - **Partial**: Partial match (e.g., 1 ideal-customer term or 500–1,999 extracted characters).
  - **Unverified**: Signal data unavailable or not confirmed.
  - **Not applicable**: Rule does not apply to the selected business category (e.g., booking for non-hospitality/clinic businesses).

---

## 6. Managing Prospects (`/leads` and `/leads/[id]`)

- Open **Lead Database** (`/leads`) to see total, researched, and awaiting-research counts alongside the **Lead ranking** table.
- Filter rows using **All**, **High**, **Medium**, **Low**, or **Pending**.
- Use **Find a business...** to filter by company name or URL, and click **Highest score first** / **Lowest score first** in the footer to flip sort order.
- Click **View findings** on any researched row to open its **Prospect Profile** (`/leads/[id]`), where you can visit the external site, re-run research, and inspect the full qualification breakdown.

---

## 7. Reviewing Research Evidence (`/research`)

Open **Research** (`/research`) to browse only the prospects that have completed research. Select any business under **Select a business** to switch between evidence reports, inspect signal excerpts, and read the **Extracted page preview** (up to 1,800 characters of Markdown returned by Olostep).

---

## 8. Exporting CSV (`/discover`)

1. On **Find Leads** (`/discover`), once at least one lead is discovered, click **Export CSV** in the **Website research** bar.
2. Your browser downloads `prospectra-prospects-YYYY-MM-DD.csv` with UTF-8 BOM encoding.
3. Both researched and pending leads are included (`Priority` shows `Pending` for unresearched rows).

---

## 9. Understanding Activity History (`/activity`)

Open **Activity** (`/activity`) to review a chronological log of workspace actions:
- **Discovery**: Logged when a search finishes.
- **Research**: Logged the first time a website is scraped.
- **Re-research**: Logged when **Research again** completes on a previously researched lead.

Up to 100 recent events are retained in browser `localStorage`.

---

## 10. Understanding Credit Consumption

The **Sidebar** displays:
- **Search credits**: Credits reported by Olostep for the most recent discovery search (`—` before your first search or after starting a new search).
- **Research credits**: Cumulative credits reported by Olostep across successful website scrapes in the current search session.

If Olostep does not return `credits_consumed` on a response, counters remain unchanged.
