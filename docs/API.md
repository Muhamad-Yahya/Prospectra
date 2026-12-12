# Prospectra API Reference

Prospectra exposes two server-side Next.js App Router API endpoints (`runtime = "nodejs"`). Both endpoints act as authenticated server proxies to the **Olostep REST API** using `process.env.OLOSTEP_API_KEY`.

---

## 1. Discover Prospects

- **Endpoint**: `/api/discover`
- **Method**: `POST`
- **Source**: `src/app/api/discover/route.ts`
- **Upstream Integration**: `POST https://api.olostep.com/v1/searches` (60-second timeout, `cache: "no-store"`)
- **Purpose**: Validates the search brief, constructs a discovery query prioritizing official business websites, calls Olostep Search, filters valid HTTP(S) URLs, deduplicates normalized URLs, and returns `Lead[]`.

### Request Body

Validated with Zod (`requestSchema`):

| Field | Type | Required | Constraints | Default |
| --- | --- | --- | --- | --- |
| `businessType` | `string` | Yes | Trimmed, `2–100` chars | — |
| `location` | `string` | Yes | Trimmed, `2–120` chars | — |
| `idealCustomer` | `string` | No | Trimmed, max `300` chars | `""` |
| `qualificationCriteria` | `string` | No | Trimmed, max `500` chars | `""` |
| `resultLimit` | `number` | No | Coerced integer, `1–25` | `10` |

#### Example Request

```json
{
  "businessType": "Restaurants",
  "location": "Lahore, Pakistan",
  "idealCustomer": "Independent restaurants and cafes",
  "qualificationCriteria": "Businesses with an outdated website, no website, or weak online presence.",
  "resultLimit": 10
}
```

### Upstream Olostep Request

```json
{
  "query": "Find real Restaurants businesses in Lahore, Pakistan. Target profile: Independent restaurants and cafes. Look for businesses matching these criteria: Businesses with an outdated website, no website, or weak online presence.. Prioritize individual business websites and official business pages. Return relevant business websites, not directories, articles, job listings, or generic category pages.",
  "limit": 10
}
```

### Success Response (`200 OK`)

| Field | Type | Description |
| --- | --- | --- |
| `success` | `boolean` | Always `true` on success |
| `searchId` | `string \| null` | Olostep search ID (`data?.id ?? null`) |
| `query` | `string` | Constructed query sent to Olostep |
| `leads` | `Lead[]` | Deduplicated list of discovered websites |
| `leads[].id` | `string` | `${data?.id ?? "search"}-${index}` |
| `leads[].title` | `string` | Trimmed link title or `"Untitled search result"` |
| `leads[].url` | `string` | Validated HTTP/HTTPS URL |
| `leads[].description` | `string` | Trimmed snippet or `""` |
| `leads[].status` | `"discovered"` | Fixed initial status |
| `total` | `number` | Count of returned `leads` |
| `creditsConsumed` | `number \| null` | `data.credits_consumed` if numeric, else `null` |
| `provider` | `"Olostep"` | Upstream provider identifier |

### Error Responses

| Status | Condition | Body |
| --- | --- | --- |
| `400` | Zod validation failure | `{ error: "Please provide a valid business category and location.", details: fieldErrors }` |
| `429` | Olostep rate limit (`429`) | `{ error: "Olostep rate limit reached. Please wait before trying again.", providerStatus: 429 }` |
| `502` | Other non-OK Olostep response (`401` gets API key message) | `{ error: "...", providerStatus: number }` |
| `503` | `OLOSTEP_API_KEY` missing | `{ error: "Olostep API key is missing. Add it to .env.local." }` |
| `504` | Request timeout / abort (> 60s) | `{ error: "The search took too long. Please try again." }` |
| `500` | Unexpected server error | `{ error: "An unexpected error occurred while discovering prospects." }` |

---

## 2. Research Website

- **Endpoint**: `/api/research`
- **Method**: `POST`
- **Source**: `src/app/api/research/route.ts`
- **Upstream Integration**: `POST https://api.olostep.com/v1/scrapes` (90-second timeout, `cache: "no-store"`)
- **Purpose**: Normalizes and validates the target website URL, scrapes Markdown via Olostep, scans up to 50,000 characters for 7 digital presence signals, computes `gapScore`, and returns structured research evidence.

### Request Body

Validated with Zod (`requestSchema`):

| Field | Type | Required | Constraints |
| --- | --- | --- | --- |
| `url` | `string` | Yes | Trimmed, `1–2048` chars |
| `title` | `string` | No | Max `500` chars |
| `description` | `string` | No | Max `10000` chars |

#### URL Normalization & Safety Rules (`normalizeWebsiteUrl`)

- Prepends `https://` if `http://` or `https://` is absent.
- Rejects non-HTTP(S) schemes, hostnames without `.`, `localhost`, `*.local`, and `*.internal`.

#### Example Request

```json
{
  "url": "https://example-bistro.com",
  "title": "Example Bistro",
  "description": "Neighborhood cafe in Lahore"
}
```

### Upstream Olostep Request

```json
{
  "url_to_scrape": "https://example-bistro.com/",
  "formats": ["markdown"]
}
```

### Success Response (`200 OK`)

| Field | Type | Description |
| --- | --- | --- |
| `success` | `boolean` | Always `true` on success |
| `research` | `object` | Extracted research payload |
| `research.url` | `string` | Normalized target URL |
| `research.title` | `string` | Provided `title`, else scraped metadata title, else `url` |
| `research.description` | `string \| undefined` | Optional description passed in request |
| `research.pageStatus` | `number \| null` | `data.result.page_metadata.status_code` if numeric, else `null` |
| `research.contentLength` | `number` | Full length of `markdown_content` |
| `research.preview` | `string` | First `1800` characters of Markdown |
| `research.signals` | `Signal[]` | Array of 7 checked signals (`label`, `found`, `evidence`) |
| `research.gapScore` | `number` | `Math.round(((total - detected) / total) * 100)` |
| `research.detectedSignals` | `number` | Count of signals where `found === true` |
| `research.totalSignals` | `number` | Total signals checked (`7`) |
| `research.interpretation` | `string` | Fixed disclaimer explaining homepage-level scope |
| `research.researchedAt` | `string` | ISO-8601 timestamp (`new Date().toISOString()`) |
| `scrapeId` | `string \| null` | Olostep scrape ID (`data?.id ?? null`) |
| `creditsConsumed` | `number \| null` | `data.credits_consumed` if numeric, else `null` |
| `provider` | `"Olostep"` | Upstream provider identifier |

### Error Responses

| Status | Condition | Body |
| --- | --- | --- |
| `400` | Zod validation failure | `{ error: "Invalid research request.", details: flattenedErrors }` |
| `400` | Invalid or disallowed URL | `{ error: "A valid website URL is required.", received: string }` |
| `422` | Scrape succeeded but returned empty Markdown | `{ error: "The scrape completed but no Markdown content was returned...", pageStatus, creditsConsumed }` |
| `429` | Olostep rate limit (`429`) | `{ error: "Olostep rate limit reached. Try again later.", providerStatus: 429 }` |
| `502` | Other non-OK Olostep response (`401` gets key rejection message) | `{ error: "...", providerStatus: number }` |
| `503` | `OLOSTEP_API_KEY` missing | `{ error: "Olostep API key is not configured." }` |
| `504` | Request timeout / abort (> 90s) | `{ error: "Website research timed out. Try another website." }` |
| `500` | Unexpected server error | `{ error: "An unexpected error occurred during website research." }` |

---

## Credit Usage Notes

- Both endpoints forward Olostep's `credits_consumed` field as `creditsConsumed` (`number | null`).
- Note that when `/api/research` returns `422` (empty Markdown), `creditsConsumed` is still included in the JSON payload, though the client only increments `researchCredits` on successful (`200`) research responses.
- Exact per-call credit cost is determined by your Olostep plan and API response; Prospectra displays the values reported by Olostep without hardcoding fixed credit costs.
