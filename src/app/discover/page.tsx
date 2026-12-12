
"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileSearch,
  LoaderCircle,
} from "lucide-react";
import LeadQualification from "@/components/LeadQualification";
import LeadRanking from "@/components/LeadRanking";
import Sidebar from "@/components/layout/Sidebar";
import { useScoutIQ } from "@/context/ScoutIQContext";
import type {
  Lead,
  Research,
  SearchBrief,
} from "@/context/ScoutIQContext";
import { exportLeadsToCsv } from "@/lib/export-csv";
import { calculateQualification } from "@/lib/qualification";

type ResearchResponse = {
  success: boolean;
  research?: Research;
  creditsConsumed: number | null;
  error?: string;
};

export default function Home() {
  // Persistent workspace state shared across the application.
  const {
    brief,
    setBrief,
    leads,
    setLeads,
    researchResults,
    setResearchResults,
    addActivity,
    searchId,
    setSearchId,
    searchQuery,
    setSearchQuery,
    searchCredits,
    setSearchCredits,
    researchCredits,
    setResearchCredits,
    isHydrated,
  } = useScoutIQ();

  // Temporary page-specific UI state.
  const [prospectsExpanded, setProspectsExpanded] = useState(true);
  const [rankingExpanded, setRankingExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [researchingId, setResearchingId] = useState<string | null>(null);
  const [researchAllLoading, setResearchAllLoading] = useState(false);
  const [batchProgress, setBatchProgress] = useState({
    completed: 0,
    total: 0,
  });
  const [error, setError] = useState("");
  const [researchError, setResearchError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedResearchId, setSelectedResearchId] = useState<string | null>(
    null,
  );

  const selectedResearch = selectedResearchId
    ? researchResults[selectedResearchId] ?? null
    : null;

  const selectedLead = selectedResearchId
    ? leads.find((lead) => lead.id === selectedResearchId) ?? null
    : null;

  const qualifications = Object.fromEntries(
    leads.flatMap((lead) => {
      const research = researchResults[lead.id];
      if (!research) return [];

      return [
        [
          lead.id,
          calculateQualification({
            lead,
            research: {
              ...research,
              pageStatus: research.pageStatus ?? 0,
            },
            businessType: brief.businessType,
            location: brief.location,
            idealCustomer: brief.idealCustomer,
            qualificationCriteria: brief.qualificationCriteria,
          }),
        ] as const,
      ];
    }),
  );

  useEffect(() => {
    if (!selectedResearchId || !selectedResearch) return;

    const frame = requestAnimationFrame(() => {
      document.getElementById("research-findings")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [selectedResearchId, selectedResearch]);

  useEffect(() => {
    if (leads.length === 0) return;

    const frame = requestAnimationFrame(() => {
      document.getElementById("prospect-records")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [leads]);

  function updateBrief(field: keyof SearchBrief, value: string) {
    setBrief((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setResearchError("");
    setSuccessMessage("");

    // Clear the previous search and its research before starting a new one.
    setLeads([]);
    setResearchResults({});
    setSelectedResearchId(null);
    setSearchId(null);
    setSearchCredits(null);
    setResearchCredits(0);
    setSearchQuery("");

    try {
      const response = await fetch("/api/discover", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...brief,
          resultLimit: Number(brief.resultLimit),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Discovery failed.");
      }

      const discoveredLeads = data.leads ?? [];
      setLeads(discoveredLeads);
      addActivity(
        "discovery",
        "Lead discovery completed",
        `${discoveredLeads.length} prospects discovered for ${brief.businessType} in ${brief.location}.`,
      );
      setProspectsExpanded(true);
      setSearchId(data.searchId ?? null);
      setSearchCredits(data.creditsConsumed ?? null);
      setSearchQuery(data.query ?? "");

      setSuccessMessage(
        data.total > 0
          ? `Discovery completed. Olostep returned ${data.total} results.`
          : "Search completed, but no usable website links were returned. Try a broader search.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Discovery failed.");
    } finally {
      setLoading(false);
    }
  }

  async function researchWebsite(lead: Lead) {
    setResearchingId(lead.id);
    setResearchError("");
    setSelectedResearchId(lead.id);

    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: lead.url,
          title: lead.title,
          description: lead.description,
        }),
      });

      const data = (await response.json()) as ResearchResponse;

      console.log(
        "Research API response:",
        response.status,
        JSON.stringify(data, null, 2),
      );

      if (!response.ok || !data.success || !data.research) {
        throw new Error(data.error || "Website research failed.");
      }

      addActivity(
        researchResults[lead.id] ? "research_again" : "research",
        researchResults[lead.id]
          ? "Website researched again"
          : "Website research completed",
        `Research completed for ${lead.title} (${lead.url}).`,
      );

      setResearchResults((current) => ({
        ...current,
        [lead.id]: data.research!,
      }));

      if (typeof data.creditsConsumed === "number") {
        setResearchCredits((current) => current + data.creditsConsumed!);
      }
    } catch (err) {
      setResearchError(
        err instanceof Error ? err.message : "Website research failed.",
      );
    } finally {
      setResearchingId(null);
    }
  }

  async function researchNextBatch() {
    if (researchAllLoading) return;

    const pendingLeads = leads
      .filter((lead) => !researchResults[lead.id])
      .slice(0, 5);

    if (pendingLeads.length === 0) {
      setSuccessMessage("All discovered leads have been researched.");
      return;
    }

    setResearchAllLoading(true);
    setResearchError("");
    setSuccessMessage("");

    setBatchProgress({
      completed: 0,
      total: pendingLeads.length,
    });

    try {
      for (const [index, lead] of pendingLeads.entries()) {
        await researchWebsite(lead);

        setBatchProgress({
          completed: index + 1,
          total: pendingLeads.length,
        });
      }

      setSuccessMessage(
        `Batch finished. Attempted research on ${pendingLeads.length} leads.`,
      );
    } finally {
      setResearchAllLoading(false);
    }
  }

  // Avoid rendering stale defaults before localStorage has been restored.
  if (!isHydrated) {
    return (
      <div className="app-shell">
        <main className="main-area">
          <div className="workspace">
            <p className="page-eyebrow">Prospectra workspace</p>
            <h1 className="page-heading">Restoring your workspace...</h1>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar />

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span aria-hidden="true">/</span>{" "}
            <strong>Find Leads</strong>
          </div>

          <div className="topbar-right">
            <div className="connection-state">
              <span
                className="state-dot"
                style={{ background: "#1e6b4b" }}
              />
              Olostep connected
            </div>
          </div>
        </header>

        <div className="workspace">
          <section>
            <p className="page-eyebrow">Prospecting workspace</p>
            <h1 className="page-heading">Find your next customer.</h1>
            <p className="page-description">
              Discover businesses, investigate their websites and identify
              digital presence gaps using evidence from the pages themselves.
            </p>
          </section>

          <section className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Discovered results</div>
              <div className="metric-value">
                {String(leads.length).padStart(2, "0")}
              </div>
              <div className="metric-note">Current search results</div>
            </div>

            <div className="metric-card">
              <div className="metric-label">Websites researched</div>
              <div className="metric-value">
                {String(Object.keys(researchResults).length).padStart(2, "0")}
              </div>
              <div className="metric-note">Successfully scraped pages</div>
            </div>

            <div className="metric-card">
              <div className="metric-label">Research credits</div>
              <div className="metric-value">{researchCredits}</div>
              <div className="metric-note">
                Reported scrape usage this session
              </div>
            </div>
          </section>

          <section className="content-grid">
            <div className="panel">
              <div className="panel-header">
                <p className="page-eyebrow">01 / Define your search</p>
                <h2 className="section-heading">Ideal customer profile</h2>
                <p className="section-caption">
                  Describe the businesses you want to discover.
                </p>
              </div>

              <div className="panel-body">
                <form onSubmit={handleSubmit}>
                  <div className="form-grid">
                    <div className="form-field">
                      <label className="field-label" htmlFor="businessType">
                        Business category
                      </label>
                      <input
                        className="field-input"
                        id="businessType"
                        value={brief.businessType}
                        onChange={(event) =>
                          updateBrief("businessType", event.target.value)
                        }
                        required
                      />
                    </div>

                    <div className="form-field">
                      <label className="field-label" htmlFor="location">
                        Target location
                      </label>
                      <input
                        className="field-input"
                        id="location"
                        value={brief.location}
                        onChange={(event) =>
                          updateBrief("location", event.target.value)
                        }
                        required
                      />
                    </div>

                    <div className="form-field full">
                      <label className="field-label" htmlFor="idealCustomer">
                        Ideal customer
                      </label>
                      <input
                        className="field-input"
                        id="idealCustomer"
                        value={brief.idealCustomer}
                        onChange={(event) =>
                          updateBrief("idealCustomer", event.target.value)
                        }
                      />
                    </div>

                    <div className="form-field full">
                      <label
                        className="field-label"
                        htmlFor="qualificationCriteria"
                      >
                        Qualification criteria
                      </label>
                      <textarea
                        className="field-textarea"
                        id="qualificationCriteria"
                        value={brief.qualificationCriteria}
                        onChange={(event) =>
                          updateBrief(
                            "qualificationCriteria",
                            event.target.value,
                          )
                        }
                      />
                      <p className="field-hint">
                        Research currently measures website signals. It does
                        not yet verify every qualification criterion.
                      </p>
                    </div>

                    <div className="form-field">
                      <label className="field-label" htmlFor="resultLimit">
                        Maximum results
                      </label>
                      <select
                        className="field-select"
                        id="resultLimit"
                        value={brief.resultLimit}
                        onChange={(event) =>
                          updateBrief("resultLimit", event.target.value)
                        }
                      >
                        <option value="5">5 results</option>
                        <option value="10">10 results</option>
                        <option value="15">15 results</option>
                        <option value="25">25 results</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-actions">
                    <span className="form-footnote">
                      Discovery uses search; research scrapes individual pages.
                    </span>

                    <button
                      className="primary-button"
                      type="submit"
                      disabled={loading || researchingId !== null}
                    >
                      {loading ? (
                        <>
                          <LoaderCircle className="animate-spin" />
                          Searching...
                        </>
                      ) : (
                        <>
                          Discover prospects
                          <ArrowRight />
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {error && (
                  <div className="notice" role="alert">
                    <strong>Search failed:</strong> {error}
                  </div>
                )}

                {successMessage && (
                  <div className="saved-message" role="status">
                    {successMessage}
                  </div>
                )}
              </div>
            </div>

            <aside className="panel">
              <div className="status-panel">
                <div className="status-topline">
                  <span className="status-label">Research engine</span>
                  <span className="status-tag">Connected</span>
                </div>

                <h2 className="status-title">Investigate the evidence.</h2>
                <p className="status-description">
                  Search finds candidate pages. Research extracts their
                  content. Prospectra then checks which digital presence signals
                  appear in the returned page.
                </p>

                <div className="status-divider" />

                <ul className="check-list">
                  <li>
                    <span className="check-icon complete">✓</span>
                    <span>Live business discovery</span>
                  </li>
                  <li>
                    <span className="check-icon complete">✓</span>
                    <span>Website Markdown extraction</span>
                  </li>
                  <li>
                    <span className="check-icon complete">✓</span>
                    <span>Deterministic signal detection</span>
                  </li>
                  <li>
                    <span className="check-icon complete">✓</span>
                    <span>Evidence excerpts for detected signals</span>
                  </li>
                  <li>
                    <span className="check-icon">–</span>
                    <span>Lead qualification and outreach</span>
                  </li>
                </ul>

                <div className="notice">
                  <strong>Scoring limitation:</strong> A missing signal means
                  it was not detected in the scraped page. It does not prove
                  the business lacks that feature elsewhere.
                </div>
              </div>
            </aside>
          </section>

          <section className="bottom-section">
            {leads.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border border-[#E2DDD5] bg-[#FCFBF9] p-4">
                <div>
                  <p className="text-sm font-semibold text-[#1C1B18]">
                    Website research
                  </p>

                  <p className="mt-1 text-xs text-[#858076]">
                    {leads.filter((lead) => !researchResults[lead.id]).length}{" "}
                    leads remaining · 5 websites per batch
                  </p>

                  {researchAllLoading && (
                    <p className="mt-2 text-xs text-[#B85028]">
                      Processing {batchProgress.completed} of{" "}
                      {batchProgress.total}...
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={researchNextBatch}
                  disabled={
                    researchAllLoading ||
                    leads.every((lead) => researchResults[lead.id])
                  }
                  className="bg-[#B85028] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#963F1E] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {researchAllLoading
                    ? "Researching..."
                    : leads.every((lead) => researchResults[lead.id])
                      ? "All leads researched"
                      : "Research next 5"}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    exportLeadsToCsv({
                      leads,
                      researchResults,
                      qualifications,
                      location: brief.location,
                    })
                  }
                  disabled={leads.length === 0}
                  className="inline-flex items-center gap-2 rounded-md border border-[#E2DDD5] bg-[#FCFBF9] px-4 py-2 text-sm font-medium text-[#1C1B18] transition hover:bg-[#EFECE6] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download size={16} />
                  Export CSV
                </button>
              </div>
            )}

            {leads.length > 0 && (
              <section
                id="prospect-records"
                className="rounded-lg border border-[#E2DDD5] bg-[#FCFBF9]"
                style={{ scrollMarginTop: "24px" }}
              >
                <button
                  type="button"
                  onClick={() => setRankingExpanded((prev) => !prev)}
                  aria-expanded={rankingExpanded}
                  aria-controls="lead-ranking-content"
                  className="flex w-full items-center justify-between p-4 text-left"
                >
                  <div>
                    <h2 className="font-semibold text-[#1C1B18]">
                      Lead Ranking
                    </h2>
                    <p className="mt-1 text-sm text-[#858076]">
                      Prioritized prospects based on qualification scores
                    </p>
                  </div>

                  {rankingExpanded ? (
                    <ChevronUp size={18} />
                  ) : (
                    <ChevronDown size={18} />
                  )}
                </button>

                {rankingExpanded && (
                  <div
                    id="lead-ranking-content"
                    className="border-t border-[#E2DDD5] p-4"
                  >
                    <LeadRanking
                      leads={leads}
                      researchResults={researchResults}
                      brief={brief}
                      onSelectLead={setSelectedResearchId}
                    />
                  </div>
                )}
              </section>
            )}

            <section className="rounded-lg border border-[#E2DDD5] bg-[#FCFBF9]">
              <button
                type="button"
                onClick={() => setProspectsExpanded((prev) => !prev)}
                aria-expanded={prospectsExpanded}
                aria-controls="prospect-records-list"
                className="flex w-full items-center justify-between p-4 text-left"
              >
                <div>
                  <h2 className="font-semibold text-[#1C1B18]">
                    Prospect Records
                  </h2>
                  <p className="mt-1 text-sm text-[#858076]">
                    {leads.length} discovered businesses
                  </p>
                </div>

                {prospectsExpanded ? (
                  <ChevronUp size={18} />
                ) : (
                  <ChevronDown size={18} />
                )}
              </button>

              {prospectsExpanded && (
                <div
                  id="prospect-records-list"
                  className="border-t border-[#E2DDD5] p-4"
                >
                  {leads.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">
                        <FileSearch />
                      </div>
                      <h3 className="empty-title">No prospects yet</h3>
                      <p className="empty-description">
                        Run a discovery search to populate this list with
                        real results from Olostep.
                      </p>
                    </div>
                  ) : (
                    <div>
                      {leads.map((lead, index) => {
                        const isResearching = researchingId === lead.id;
                        const hasResearch = Boolean(researchResults[lead.id]);

                        return (
                          <div
                            key={lead.id}
                            style={{
                              display: "grid",
                              gridTemplateColumns: "36px minmax(0, 1fr)",
                              gap: 12,
                              padding: "16px 18px",
                              borderBottom:
                                index === leads.length - 1
                                  ? "none"
                                  : "1px solid var(--border-hairline)",
                            }}
                          >
                            <div className="empty-icon">
                              <Building2 />
                            </div>

                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontSize: 12,
                                  fontWeight: 600,
                                  overflowWrap: "anywhere",
                                }}
                              >
                                {lead.title}
                              </div>

                              <a
                                href={lead.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 5,
                                  marginTop: 5,
                                  color: "var(--accent-primary)",
                                  fontSize: 10,
                                  overflowWrap: "anywhere",
                                }}
                              >
                                {lead.url}
                                <ExternalLink size={11} />
                              </a>

                              {lead.description && (
                                <p
                                  style={{
                                    margin: "7px 0 0",
                                    color: "var(--text-secondary)",
                                    fontSize: 11,
                                    lineHeight: 1.6,
                                  }}
                                >
                                  {lead.description}
                                </p>
                              )}

                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  flexWrap: "wrap",
                                  gap: 9,
                                  marginTop: 12,
                                }}
                              >
                                <button
                                  type="button"
                                  className="primary-button"
                                  disabled={
                                    isResearching || researchingId !== null
                                  }
                                  onClick={() => researchWebsite(lead)}
                                >
                                  {isResearching ? (
                                    <>
                                      <LoaderCircle className="animate-spin" />
                                      Researching...
                                    </>
                                  ) : (
                                    <>
                                      <FileSearch />
                                      {hasResearch
                                        ? "Research again"
                                        : "Research website"}
                                    </>
                                  )}
                                </button>

                                {hasResearch && (
                                  <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={() =>
                                      setSelectedResearchId(lead.id)
                                    }
                                  >
                                    View findings
                                  </button>
                                )}

                                {hasResearch && (
                                  <span className="status-tag">Researched</span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>

            {researchError && (
              <div className="notice" role="alert">
                <strong>Research failed:</strong> {researchError}
              </div>
            )}
          </section>

          {selectedResearch && (
            <section
              id="research-findings"
              className="bottom-section"
              style={{ scrollMarginTop: "24px" }}
            >
              <div>
                <p className="page-eyebrow">03 / Research findings</p>
                <h2 className="section-heading">{selectedResearch.title}</h2>
                <p className="section-caption">
                  <a
                    href={selectedResearch.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "var(--accent-primary)" }}
                  >
                    {selectedResearch.url}
                  </a>
                </p>
              </div>

              <div className="panel" style={{ marginTop: 14 }}>
                <div className="panel-body">
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                      gap: 12,
                    }}
                  >
                    <div className="metric-card">
                      <div className="metric-label">Digital presence gap</div>
                      <div className="metric-value">
                        {selectedResearch.gapScore}
                        <span style={{ fontSize: 13 }}>/100</span>
                      </div>
                      <div className="metric-note">
                        Higher means more signals were not detected
                      </div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-label">Signals detected</div>
                      <div className="metric-value">
                        {selectedResearch.detectedSignals}/
                        {selectedResearch.totalSignals}
                      </div>
                      <div className="metric-note">
                        Detected in this page&apos;s content
                      </div>
                    </div>

                    <div className="metric-card">
                      <div className="metric-label">Page status</div>
                      <div className="metric-value">
                        {selectedResearch.pageStatus ?? "—"}
                      </div>
                      <div className="metric-note">
                        HTTP status reported by scraper
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: 25 }}>
                    <h3 className="section-heading">Website signals</h3>
                    <p className="section-caption">
                      Each finding is based on the scraped page content.
                    </p>

                    <div style={{ marginTop: 14 }}>
                      {selectedResearch.signals.map((signal) => (
                        <div
                          key={signal.label}
                          style={{
                            display: "grid",
                            gridTemplateColumns:
                              "minmax(150px, 0.8fr) minmax(0, 1.5fr)",
                            gap: 14,
                            padding: "13px 0",
                            borderBottom: "1px solid var(--border-hairline)",
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                              }}
                            >
                              {signal.label}
                            </div>

                            <div
                              style={{
                                marginTop: 5,
                                color: signal.found
                                  ? "var(--status-success)"
                                  : "var(--status-warning)",
                                fontSize: 10,
                                fontWeight: 600,
                              }}
                            >
                              {signal.found
                                ? "Detected"
                                : "Not detected in page"}
                            </div>
                          </div>

                          <div
                            style={{
                              color: "var(--text-secondary)",
                              fontSize: 11,
                              lineHeight: 1.6,
                            }}
                          >
                            {signal.evidence
                              ? `“${signal.evidence}”`
                              : "No matching evidence was found in the extracted page content."}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ marginTop: 25 }}>
                    <h3 className="section-heading">
                      Extracted page preview
                    </h3>
                    <p className="section-caption">
                      First portion of the Markdown returned by Olostep.
                    </p>

                    <pre
                      style={{
                        marginTop: 12,
                        maxHeight: 280,
                        overflow: "auto",
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                        padding: 15,
                        border: "1px solid var(--border-hairline)",
                        borderRadius: 6,
                        background: "var(--bg-muted)",
                        color: "var(--text-secondary)",
                        fontFamily: "var(--font-mono)",
                        fontSize: 10,
                        lineHeight: 1.7,
                      }}
                    >
                      {selectedResearch.preview}
                    </pre>
                  </div>

                  <div className="notice">
                    <strong>Interpretation:</strong>{" "}
                    {selectedResearch.interpretation}
                    <br />
                    <br />
                    Researched at:{" "}
                    {new Date(
                      selectedResearch.researchedAt,
                    ).toLocaleString()}
                  </div>
                </div>
              </div>
            </section>
          )}

          {selectedResearchId &&
            researchResults[selectedResearchId] &&
            selectedLead && (
              <LeadQualification
                lead={selectedLead}
                research={{
                  ...researchResults[selectedResearchId],
                  pageStatus:
                    researchResults[selectedResearchId].pageStatus ?? 0,
                }}
                businessType={brief.businessType}
                location={brief.location}
                idealCustomer={brief.idealCustomer}
                qualificationCriteria={brief.qualificationCriteria}
              />
            )}

          {searchId && (
            <div className="notice">
              <strong>Discovery search ID:</strong>{" "}
              <span style={{ fontFamily: "var(--font-mono)" }}>
                {searchId}
              </span>
              <br />
              <strong>Search query:</strong> {searchQuery}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
