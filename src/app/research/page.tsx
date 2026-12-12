
"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, FileSearch } from "lucide-react";
import LeadQualification from "@/components/LeadQualification";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import { useScoutIQ } from "@/context/ScoutIQContext";

export default function ResearchPage() {
  const {
    leads,
    researchResults,
    brief,
    isHydrated,
  } = useScoutIQ();

  const researchedLeads = leads.filter(
    (lead) => Boolean(researchResults[lead.id]),
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeId =
    selectedId && researchResults[selectedId]
      ? selectedId
      : researchedLeads[0]?.id ?? null;

  const selectedLead =
    researchedLeads.find((lead) => lead.id === activeId) ?? null;

  const selectedResearch = activeId
    ? researchResults[activeId] ?? null
    : null;

  if (!isHydrated) {
    return (
      <WorkspaceShell title="Research">
        <p className="section-caption">Loading research records...</p>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell title="Research">
      <section>
        <p className="page-eyebrow">03 / Evidence library</p>
        <h1 className="page-heading">Research findings.</h1>
        <p className="page-description">
          Review extracted website signals, source evidence, and qualification
          assessments for researched prospects.
        </p>
      </section>

      <section className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Research records</div>
          <div className="metric-value">{researchedLeads.length}</div>
          <div className="metric-note">Successfully researched websites</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Signals detected</div>
          <div className="metric-value">
            {researchedLeads.reduce(
              (total, lead) =>
                total + researchResults[lead.id].detectedSignals,
              0,
            )}
          </div>
          <div className="metric-note">Across researched pages</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Signals checked</div>
          <div className="metric-value">
            {researchedLeads.reduce(
              (total, lead) =>
                total + researchResults[lead.id].totalSignals,
              0,
            )}
          </div>
          <div className="metric-note">Across researched pages</div>
        </div>
      </section>

      {researchedLeads.length === 0 ? (
        <section className="panel">
          <div className="empty-state">
            <div className="empty-icon">
              <FileSearch />
            </div>
            <h2 className="empty-title">No research findings yet</h2>
            <p className="empty-description">
              Discover prospects and run website research to populate this
              evidence library.
            </p>
            <Link href="/discover" className="primary-button">
              Find prospects <ArrowRight />
            </Link>
          </div>
        </section>
      ) : (
        <>
          <section className="panel">
            <div className="panel-header">
              <p className="page-eyebrow">Research records</p>
              <h2 className="section-heading">Select a business</h2>
              <p className="section-caption">
                Choose a researched prospect to inspect its findings.
              </p>
            </div>

            <div className="panel-body">
              <div className="flex flex-col gap-2">
                {researchedLeads.map((lead) => {
                  const research = researchResults[lead.id];
                  const active = activeId === lead.id;

                  return (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => setSelectedId(lead.id)}
                      className={`flex flex-wrap items-center justify-between gap-3 border p-4 text-left transition ${
                        active
                          ? "border-[#B85028] bg-[#EFECE6]"
                          : "border-[#E2DDD5] bg-[#FCFBF9] hover:bg-[#EFECE6]"
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[#1C1B18]">
                          {lead.title}
                        </span>
                        <span className="mt-1 block break-all text-xs text-[#858076]">
                          {lead.url}
                        </span>
                      </span>

                      <span className="text-xs text-[#5C5850]">
                        {research.detectedSignals}/
                        {research.totalSignals} signals detected
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {selectedLead && selectedResearch && (
            <>
              <section className="bottom-section">
                <div>
                  <p className="page-eyebrow">Evidence report</p>
                  <h2 className="section-heading">
                    {selectedResearch.title}
                  </h2>
                  <p className="section-caption">
                    <a
                      href={selectedResearch.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#B85028]"
                    >
                      {selectedResearch.url}
                    </a>
                  </p>
                </div>

                <div className="metrics-grid">
                  <div className="metric-card">
                    <div className="metric-label">Digital presence gap</div>
                    <div className="metric-value">
                      {selectedResearch.gapScore}/100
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
                      From the extracted page content
                    </div>
                  </div>

                  <div className="metric-card">
                    <div className="metric-label">HTTP status</div>
                    <div className="metric-value">
                      {selectedResearch.pageStatus ?? "—"}
                    </div>
                    <div className="metric-note">
                      Status reported by scraper
                    </div>
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h3 className="section-heading">Website signals</h3>
                    <p className="section-caption">
                      Evidence excerpts returned from the scraped page.
                    </p>
                  </div>

                  <div className="panel-body">
                    {selectedResearch.signals.map((signal) => (
                      <div
                        key={signal.label}
                        className="grid grid-cols-1 gap-3 border-b border-[#E2DDD5] py-4 md:grid-cols-[180px_minmax(0,1fr)]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1C1B18]">
                            {signal.label}
                          </p>
                          <p
                            className={`mt-1 text-xs font-semibold ${
                              signal.found
                                ? "text-[#1E6B4B]"
                                : "text-[#9A6214]"
                            }`}
                          >
                            {signal.found
                              ? "Detected"
                              : "Not detected in page"}
                          </p>
                        </div>

                        <p className="text-sm leading-6 text-[#5C5850]">
                          {signal.evidence
                            ? `“${signal.evidence}”`
                            : "No matching evidence was found in the extracted page content."}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h3 className="section-heading">Extracted page preview</h3>
                    <p className="section-caption">
                      Markdown content returned by Olostep.
                    </p>
                  </div>

                  <div className="panel-body">
                    <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words border border-[#E2DDD5] bg-[#EFECE6] p-4 font-mono text-xs leading-6 text-[#5C5850]">
                      {selectedResearch.preview}
                    </pre>
                  </div>
                </div>

                <div className="notice">
                  <strong>Interpretation:</strong>{" "}
                  {selectedResearch.interpretation}
                  <p className="mt-2">
                    Researched at:{" "}
                    {new Date(
                      selectedResearch.researchedAt,
                    ).toLocaleString()}
                  </p>
                </div>
              </section>

              <LeadQualification
                lead={selectedLead}
                research={{
                  ...selectedResearch,
                  pageStatus: selectedResearch.pageStatus ?? 0,
                }}
                businessType={brief.businessType}
                location={brief.location}
                idealCustomer={brief.idealCustomer}
                qualificationCriteria={brief.qualificationCriteria}
              />
            </>
          )}
        </>
      )}
    </WorkspaceShell>
  );
}
