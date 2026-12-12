
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

export type SearchBrief = {
  businessType: string;
  location: string;
  idealCustomer: string;
  qualificationCriteria: string;
  resultLimit: string;
};

export type Lead = {
  id: string;
  title: string;
  url: string;
  description: string;
  status: "discovered";
};

export type Signal = {
  label: string;
  found: boolean;
  evidence: string | null;
};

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

export type ActivityEvent = {
  id: string;
  type: "discovery" | "research" | "research_again";
  title: string;
  description: string;
  timestamp: string;
};

type ScoutIQContextType = {
  brief: SearchBrief;
  setBrief: Dispatch<SetStateAction<SearchBrief>>;

  leads: Lead[];
  setLeads: Dispatch<SetStateAction<Lead[]>>;

  researchResults: Record<string, Research>;
  setResearchResults: Dispatch<
    SetStateAction<Record<string, Research>>
  >;

  searchId: string | null;
  setSearchId: Dispatch<SetStateAction<string | null>>;

  searchQuery: string;
  setSearchQuery: Dispatch<SetStateAction<string>>;

  searchCredits: number | null;
  setSearchCredits: Dispatch<SetStateAction<number | null>>;

  researchCredits: number;
  setResearchCredits: Dispatch<SetStateAction<number>>;

  activity: ActivityEvent[];
  addActivity: (
    type: ActivityEvent["type"],
    title: string,
    description: string
  ) => void;

  isHydrated: boolean;
  clearWorkspace: () => void;
};

const STORAGE_KEY = "scoutiq-workspace-v1";

export const initialBrief: SearchBrief = {
  businessType: "Restaurants",
  location: "Lahore, Pakistan",
  idealCustomer: "Independent restaurants and cafes",
  qualificationCriteria:
    "Businesses with an outdated website, no website, or weak online presence.",
  resultLimit: "10",
};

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

const ScoutIQContext = createContext<ScoutIQContextType | undefined>(
  undefined,
);

export function ScoutIQProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [brief, setBrief] = useState<SearchBrief>(initialBrief);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [researchResults, setResearchResults] = useState<
    Record<string, Research>
  >({});
  const [searchId, setSearchId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchCredits, setSearchCredits] = useState<number | null>(null);
  const [researchCredits, setResearchCredits] = useState(0);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  // Restore saved workspace data after the browser loads.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const data = JSON.parse(saved) as Partial<PersistedWorkspace>;

        if (data.version === 1) {
          if (data.brief) setBrief(data.brief);
          if (Array.isArray(data.leads)) setLeads(data.leads);
          if (
            data.researchResults &&
            typeof data.researchResults === "object"
          ) {
            setResearchResults(data.researchResults);
          }

          setSearchId(data.searchId ?? null);
          setSearchQuery(data.searchQuery ?? "");
          setSearchCredits(data.searchCredits ?? null);
          setResearchCredits(data.researchCredits ?? 0);
          if (Array.isArray(data.activity)) {
            setActivity(data.activity);
          }
        }
      }
    } catch (error) {
      console.error("Could not restore Prospectra workspace:", error);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // Save workspace changes after restoration is complete.
  useEffect(() => {
    if (!isHydrated) return;

    const workspace: PersistedWorkspace = {
      version: 1,
      brief,
      leads,
      researchResults,
      searchId,
      searchQuery,
      searchCredits,
      researchCredits,
      activity,
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch (error) {
      console.error("Could not save Prospectra workspace:", error);
    }
  }, [
    isHydrated,
    brief,
    leads,
    researchResults,
    searchId,
    searchQuery,
    searchCredits,
    researchCredits,
    activity,
  ]);

  function addActivity(
    type: ActivityEvent["type"],
    title: string,
    description: string,
  ) {
    const event: ActivityEvent = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      title,
      description,
      timestamp: new Date().toISOString(),
    };

    setActivity((current) => [event, ...current].slice(0, 100));
  }

  function clearWorkspace() {
    setBrief(initialBrief);
    setLeads([]);
    setResearchResults({});
    setSearchId(null);
    setSearchQuery("");
    setSearchCredits(null);
    setResearchCredits(0);
    setActivity([]);

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.error("Could not clear Prospectra workspace:", error);
    }
  }

  return (
    <ScoutIQContext.Provider
      value={{
        brief,
        setBrief,
        leads,
        setLeads,
        researchResults,
        setResearchResults,
        searchId,
        setSearchId,
        searchQuery,
        setSearchQuery,
        searchCredits,
        setSearchCredits,
        researchCredits,
        setResearchCredits,
        activity,
        addActivity,
        isHydrated,
        clearWorkspace,
      }}
    >
      {children}
    </ScoutIQContext.Provider>
  );
}

export function useScoutIQ() {
  const context = useContext(ScoutIQContext);

  if (!context) {
    throw new Error(
      "useScoutIQ must be used inside ScoutIQProvider.",
    );
  }

  return context;
}
