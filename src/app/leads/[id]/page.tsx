
"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  FileSearch,
  Search,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";

import LeadQualification from "@/components/LeadQualification";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import { useScoutIQ, type Research } from "@/context/ScoutIQContext";

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const leadId = params.id;

  const {
    leads,
    researchResults,
    setResearchResults,
    addActivity,
    setResearchCredits,
    brief,
    isHydrated,
  } = useScoutIQ();

  const [isResearching, setIsResearching] = useState(false);
  const [researchError, setResearchError] = useState("");

  const lead = leads.find((item) => item.id === leadId);
  const research = lead ? researchResults[lead.id] : null;

  async function researchWebsite() {
    if (!lead || isResearching) return;

    setIsResearching(true);
    setResearchError("");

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

      const data = (await response.json()) as {
        success: boolean;
        research?: Research;
        creditsConsumed?: number | null;
        error?: string;
      };

      if (!response.ok || !data.success || !data.research) {
        throw new Error(data.error || "Website research failed.");
      }

      const updatedResearch = data.research;

      addActivity(
        researchResults[lead.id] ? "research_again" : "research",
        researchResults[lead.id]
          ? "Website researched again"
          : "Website research completed",
        `Research completed for ${lead.title} (${lead.url}).`,
      );

      setResearchResults((current) => ({
        ...current,
        [lead.id]: updatedResearch,
      }));

      if (typeof data.creditsConsumed === "number") {
        setResearchCredits((current) => current + data.creditsConsumed!);
      }
    } catch (error) {
      setResearchError(
        error instanceof Error
          ? error.message
          : "Something went wrong while researching this website."
      );
    } finally {
      setIsResearching(false);
    }
  }

  if (!isHydrated) {
    return (
      <WorkspaceShell title="Prospect Profile">
        <p className="section-caption">Loading prospect profile...</p>
      </WorkspaceShell>
    );
  }

  if (!lead) {
    return (
      <WorkspaceShell title="Prospect Profile">
        <section className="panel">
          <div className="empty-state">
            <h2 className="empty-title">Prospect not found</h2>
            <p className="empty-description">
              This prospect may have been removed or the workspace data
              may have changed.
            </p>
            <Link href="/leads" className="primary-button">
              <ArrowLeft />
              Back to lead database
            </Link>
          </div>
        </section>
      </WorkspaceShell>
    );
  }

  return (
    <WorkspaceShell title="Prospect Profile">
      <Link
        href="/leads"
        className="mb-5 inline-flex items-center gap-2 text-sm text-[#5C5850] hover:text-[#B85028]"
      >
        <ArrowLeft size={16} />
        Back to lead database
      </Link>

      <section>
        <p className="page-eyebrow">Prospect intelligence / Profile</p>

        <h1 className="page-heading">{lead.title}</h1>

        <p className="page-description break-all">{lead.url}</p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href={lead.url}
            target="_blank"
            rel="noopener noreferrer"
            className="secondary-button inline-flex items-center gap-2"
          >
            Visit website <ExternalLink size={14} />
          </a>

          <span className="status-tag">
            {research ? "Research completed" : "Awaiting research"}
          </span>

          <button
            type="button"
            onClick={researchWebsite}
            disabled={isResearching}
            className="primary-button inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isResearching ? (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                Researching...
              </>
            ) : research ? (
              <>
                <RefreshCw size={16} />
                Research again
              </>
            ) : (
              <>
                <FileSearch size={16} />
                Research website
              </>
            )}
          </button>
        </div>

        {researchError && (
          <div className="notice mt-4" role="alert">
            <strong>Research failed:</strong> {researchError}
          </div>
        )}

        {isResearching && (
          <p className="section-caption mt-3">
            Olostep is extracting website content and checking digital
            presence signals. This may take a few moments.
          </p>
        )}
      </section>

      <section className="panel">
        <div className="panel-header">
          <p className="page-eyebrow">Business information</p>
          <h2 className="section-heading">Prospect overview</h2>
        </div>

        <div className="panel-body">
          <p className="text-sm leading-7 text-[#5C5850]">
            {lead.description ||
              "No additional business description was returned."}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-[#858076]">Business category</p>
              <p className="mt-1 text-sm font-semibold text-[#1C1B18]">
                {brief.businessType}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#858076]">Target location</p>
              <p className="mt-1 text-sm font-semibold text-[#1C1B18]">
                {brief.location}
              </p>
            </div>
          </div>
        </div>
      </section>

      {!research ? (
        <section className="panel">
          <div className="empty-state">
            <div className="empty-icon">
              <FileSearch />
            </div>

            <h2 className="empty-title">Website research is pending</h2>

            <p className="empty-description">
              This prospect has been discovered but its website has not
              yet been researched. Use the Research Website button above
              to investigate it directly.
            </p>

            <button
              type="button"
              onClick={researchWebsite}
              disabled={isResearching}
              className="primary-button disabled:opacity-60"
            >
              {isResearching ? (
                <>
                  <LoaderCircle size={16} className="animate-spin" />
                  Researching...
                </>
              ) : (
                <>
                  <Search size={16} />
                  Research this prospect
                </>
              )}
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Digital presence gap</div>
              <div className="metric-value">{research.gapScore}/100</div>
              <div className="metric-note">
                Higher means more signals were not detected
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-label">Signals detected</div>
              <div className="metric-value">
                {research.detectedSignals}/{research.totalSignals}
              </div>
              <div className="metric-note">
                Detected in extracted page content
              </div>
            </div>

            <div className="metric-card">
              <div className="metric-label">HTTP status</div>
              <div className="metric-value">
                {research.pageStatus ?? "—"}
              </div>
              <div className="metric-note">
                Status reported by scraper
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <p className="page-eyebrow">Website investigation</p>
              <h2 className="section-heading">Evidence and signals</h2>
              <p className="section-caption">
                Findings are based on the extracted website content.
              </p>
            </div>

            <div className="panel-body">
              {research.signals.map((signal) => (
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
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2 className="section-heading">
                Extracted website content
              </h2>
              <p className="section-caption">
                Markdown preview returned by Olostep.
              </p>
            </div>

            <div className="panel-body">
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words border border-[#E2DDD5] bg-[#EFECE6] p-4 font-mono text-xs leading-6 text-[#5C5850]">
                {research.preview}
              </pre>
            </div>
          </section>

          <div className="notice">
            <strong>Research interpretation:</strong>{" "}
            {research.interpretation}
            <p className="mt-2">
              Researched at:{" "}
              {new Date(research.researchedAt).toLocaleString()}
            </p>
          </div>

          <LeadQualification
            lead={lead}
            research={{
              ...research,
              pageStatus: research.pageStatus ?? 0,
            }}
            businessType={brief.businessType}
            location={brief.location}
            idealCustomer={brief.idealCustomer}
            qualificationCriteria={brief.qualificationCriteria}
          />
        </>
      )}
    </WorkspaceShell>
  );
}
