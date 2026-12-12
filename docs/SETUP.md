# Local Setup Guide

Follow these steps to run **Prospectra** locally on Windows, macOS, or Linux.

---

## 1. Prerequisites

- **Node.js**: Version `18.18+` or `20+` (recommended LTS)
- **npm**: Included with Node.js
- **Olostep API Key**: Required for prospect discovery (`/api/discover`) and website scraping (`/api/research`)

---

## 2. Clone the Repository

```bash
git clone <your-repository-url>
cd scoutiq
```

> Note: Keep the existing project folder name as-is unless you are intentionally restructuring the repository.

---

## 3. Install Dependencies

```bash
npm install
```

---

## 4. Configure Environment Variables

Create a `.env.local` file in the project root (`scoutiq/.env.local`):

```env
OLOSTEP_API_KEY=your_olostep_api_key_here
```

### Important Security Notes

- Never commit `.env.local` or paste real API keys into documentation or source files. (`.gitignore` already excludes `.env*`.)
- Do **not** prefix the key with `NEXT_PUBLIC_`. `OLOSTEP_API_KEY` is read exclusively by server-side route handlers (`src/app/api/discover/route.ts` and `src/app/api/research/route.ts`).

---

## 5. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. You should see the **Prospectra** Overview dashboard.

---

## 6. Run a Production Build

To compile TypeScript and verify the production bundle:

```bash
npm run build
```

To run the compiled production build locally:

```bash
npm run start
```

---

## 7. Troubleshooting

### `Olostep API key is missing. Add it to .env.local.` (HTTP `503`)
- Ensure `.env.local` exists inside the Next.js project root (next to `package.json`), contains `OLOSTEP_API_KEY=...` with no surrounding spaces, and restart `npm run dev` so Next.js reloads environment variables.

### `Olostep rejected the API key.` (`401` upstream -> HTTP `502`)
- Verify the token in `.env.local` is active in your Olostep dashboard and has no trailing quotes or newline characters.

### `Olostep rate limit reached.` (HTTP `429`)
- Wait briefly before retrying discovery or batch research (`Research next 5`).

### `The scrape completed but no Markdown content was returned.` (HTTP `422`)
- Some target websites block automated scraping or render almost entirely client-side without readable text. Try another prospect URL or verify the website manually.

### Workspace data disappeared or looks empty
- Prospectra persists state in your browser's `localStorage` under the key `scoutiq-workspace-v1`. Switching browsers, using incognito mode, or clearing browser site data resets the workspace.
- Starting a new search on `/discover` intentionally clears previous `leads`, `researchResults`, and credit counters (while keeping `activity`).
