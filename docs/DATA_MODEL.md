# Data Model

This document defines the exact TypeScript data structures and LocalStorage persistence schema used in **Prospectra**.

---

## 1. Workspace Context Models (`src/context/ScoutIQContext.tsx`)

### `SearchBrief`

Stores the active discovery and qualification parameters.

```ts
export type SearchBrief = {
  businessType: string;
  location: string;
  idealCustomer: string;
  qualificationCriteria: string;
  resultLimit: string;
};
```

Default `initialBrief`:

- `businessType`: `"Restaurants"`
- `location`: `"Lahore, Pakistan"`
- `idealCustomer`: `"Independent restaurants and cafes"`
- `qualificationCriteria`: `"Businesses with an outdated website, no website, or weak online presence."`
- `resultLimit`: `"10"`

### `Lead`

Represents a discovered business returned by `POST /api/discover`.

```ts
export type Lead = {
  id: string;
  title: string;
  url: string;
  description: string;
  status: "discovered";
};
```

### `Signal`

Represents a single checked digital presence indicator from `POST /api/research`.

```ts
export type Signal = {
  label: string;
  found: boolean;
  evidence: string | null;
};
```

Standard labels emitted by `/api/research`:
- `"Phone number"`
- `"Email address"`
- `"Online booking or reservations"`
- `"Menu or product offering"`
- `"Location or address"`
- `"Social media presence"`
- `"Call to action"`

### `Research`

Stores extracted website data and signal metrics for a `Lead`, keyed by `lead.id` in `researchResults`.

```ts
export type Research = {
  url: string;
  title: string;
  description: string;
  pageStatus: number | null;
  contentLength: number;
  preview: string;
  signals: Signal[];
  gapScore: number;
  detectedSignals: number;
  totalSignals: number;
  interpretation: string;
  researchedAt: string;
};
```

### `ActivityEvent`

Represents a recorded operation in the workspace timeline (`activity`, capped at 100 items).

```ts
export type ActivityEvent = {
  id: string;
  type: "discovery" | "research" | "research_again";
  title: string;
  description: string;
  timestamp: string;
};
```

### `ScoutIQContextType`

Public shape exposed by `useScoutIQ()`:

- State + setters: `brief` / `setBrief`, `leads` / `setLeads`, `researchResults` / `setResearchResults`, `searchId` / `setSearchId`, `searchQuery` / `setSearchQuery`, `searchCredits` / `setSearchCredits`, `researchCredits` / `setResearchCredits`
- Activity: `activity`, `addActivity(type, title, description)`
- Lifecycle: `isHydrated`, `clearWorkspace()`

---

## 2. Qualification Models (`src/lib/qualification.ts`)

### `ResearchSignal` & `LeadResearch`

Input research types expected by `calculateQualification`:

```ts
export type ResearchSignal = {
  label: string;
  found: boolean;
  evidence: string | null;
};

export type LeadResearch = {
  url: string;
  title?: string;
  description?: string;
  pageStatus: number;
  contentLength: number;
  preview: string;
  signals: ResearchSignal[];
  gapScore: number;
  detectedSignals: number;
  totalSignals: number;
};
```

> Note: When passing `Research` from context into `calculateQualification`, callers normalize `pageStatus: research.pageStatus ?? 0`.

### `QualificationInput`

```ts
export type QualificationInput = {
  lead: {
    title: string;
    description?: string;
    url: string;
  };
  research: LeadResearch;
  businessType: string;
  location: string;
  idealCustomer?: string;
  qualificationCriteria?: string;
};
```

### `QualificationBreakdownItem`

Granular explanation entry for each scored criterion:

```ts
export type QualificationBreakdownItem = {
  id: string;
  category: "ICP fit" | "Digital opportunity" | "Evidence confidence";
  label: string;
  points: number;
  maxPoints: number;
  status: "detected" | "gap" | "partial" | "unverified" | "not-applicable";
  explanation: string;
  evidence: string | null;
};
```

The 11 breakdown IDs emitted in `scoreBreakdown`:

| ID | Category | Max Points |
| --- | --- | --- |
| `industry` | `ICP fit` | `20` |
| `location` | `ICP fit` | `10` |
| `ideal-customer` | `ICP fit` | `10` |
| `contact` | `Digital opportunity` | `10` |
| `booking` | `Digital opportunity` | `8` |
| `offering` | `Digital opportunity` | `7` |
| `address` | `Digital opportunity` | `5` |
| `social` | `Digital opportunity` | `4` |
| `cta` | `Digital opportunity` | `6` |
| `http` | `Evidence confidence` | `10` |
| `content` | `Evidence confidence` | `10` |

### `QualificationResult`

```ts
export type QualificationResult = {
  priorityScore: number;
  priority: "High" | "Medium" | "Low";
  fitScore: number;
  opportunityScore: number;
  confidenceScore: number;
  digitalMaturityScore: number;
  strengths: string[];
  opportunities: string[];
  reasons: string[];
  limitations: string[];
  scoreBreakdown: QualificationBreakdownItem[];
};
```

---

## 3. Entity Relationships

```mermaid
erDiagram
    PersistedWorkspace ||--|| SearchBrief : "stores"
    PersistedWorkspace ||--o{ Lead : "contains"
    PersistedWorkspace ||--o{ ActivityEvent : "logs (max 100)"
    Lead ||--o| Research : "mapped by lead.id"
    Research ||--|{ Signal : "contains 7"
    Lead ||--o| QualificationResult : "computed from Lead + Research + SearchBrief"
    QualificationResult ||--|{ QualificationBreakdownItem : "contains 11"
```

---

## 4. LocalStorage Persistence Format

Workspace state is serialized to `window.localStorage` under key `scoutiq-workspace-v1` (preserved for backward compatibility with existing user workspaces):

```ts
type PersistedWorkspace = {
  version: 1;
  brief: SearchBrief;
  leads: Lead[];
  researchResults: Record<string, Research>;
  searchId: string | null;
  searchQuery: string;
  searchCredits: number | null;
  researchCredits: number;
  activity?: ActivityEvent[];
};
```

- **Hydration guard**: Restoration occurs inside a client `useEffect`. Only payloads with `data.version === 1` are applied.
- **Persistence guard**: Saving runs only after `isHydrated === true` so initial defaults never overwrite saved browser data on first render.
