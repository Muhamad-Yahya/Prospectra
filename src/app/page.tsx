
"use client";

import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Building2,
  FileSearch,
  Search,
  TrendingUp,
} from "lucide-react";
import Sidebar from "@/components/layout/Sidebar";
import { useScoutIQ } from "@/context/ScoutIQContext";

export default function Home() {
  const {
    leads,
    researchResults,
    searchCredits,
    researchCredits,
    brief,
    searchId,
  } = useScoutIQ();

  const researchedCount = Object.keys(researchResults).length;
  const pendingCount = Math.max(0, leads.length - researchedCount);

  const averageGap =
    researchedCount > 0
      ? Math.round(
          Object.values(researchResults).reduce(
            (total, research) => total + research.gapScore,
            0,
          ) / researchedCount,
        )
      : 0;

  const recentResearch = Object.entries(researchResults)
    .slice(-5)
    .reverse();

  return (
    <div className="app-shell">
      <Sidebar />

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span aria-hidden="true">/</span>{" "}
            <strong>Overview</strong>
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
            <p className="page-eyebrow">
              Prospectra · B2B Prospect Intelligence Platform
            </p>
            <h1 className="page-heading">Discover. Investigate. Prioritize.</h1>
            <p className="page-description">
              Monitor discovered businesses, Olostep-powered website research,
              and qualification opportunities from one workspace.
            </p>
          </section>

          <section className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Discovered prospects</div>
              <div className="metric-value">
                {String(leads.length).padStart(2, "0")}
              </div>
              <div className="metric-note">Businesses in your workspace</div>
            </div>

            <div className="metric-card">
              <div className="metric-label">Websites researched</div>
              <div className="metric-value">
                {String(researchedCount).padStart(2, "0")}
              </div>
              <div className="metric-note">Successfully researched pages</div>
            </div>

            <div className="metric-card">
              <div className="metric-label">Awaiting research</div>
              <div className="metric-value">
                {String(pendingCount).padStart(2, "0")}
              </div>
              <div className="metric-note">Discovered prospects remaining</div>
            </div>

            <div className="metric-card">
              <div className="metric-label">Average digital gap</div>
              <div className="metric-value">
                {researchedCount > 0 ? `${averageGap}%` : "—"}
              </div>
              <div className="metric-note">
                Average across researched websites
              </div>
            </div>
          </section>

          <section className="content-grid">
            <div className="panel">
              <div className="panel-header">
                <p className="page-eyebrow">Workspace activity</p>
                <h2 className="section-heading">Continue your prospecting.</h2>
                <p className="section-caption">
                  Pick up where you left off.
                </p>
              </div>

              <div className="panel-body">
                <div className="flex flex-col gap-4">
                  <Link
                    href="/discover"
                    className="flex items-center justify-between gap-4 border border-[#E2DDD5] bg-[#FCFBF9] p-4 transition hover:bg-[#EFECE6]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="empty-icon">
                        <Search />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1C1B18]">
                          Find new prospects
                        </p>
                        <p className="mt-1 text-xs text-[#858076]">
                          Discover businesses using your ideal customer profile.
                        </p>
                      </div>
                    </div>
                    <ArrowRight size={18} />
                  </Link>

                  <Link
                    href="/leads"
                    className="flex items-center justify-between gap-4 border border-[#E2DDD5] bg-[#FCFBF9] p-4 transition hover:bg-[#EFECE6]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="empty-icon">
                        <Building2 />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1C1B18]">
                          Open lead database
                        </p>
                        <p className="mt-1 text-xs text-[#858076]">
                          Browse and prioritize discovered businesses.
                        </p>
                      </div>
                    </div>
                    <ArrowRight size={18} />
                  </Link>

                  <Link
                    href="/research"
                    className="flex items-center justify-between gap-4 border border-[#E2DDD5] bg-[#FCFBF9] p-4 transition hover:bg-[#EFECE6]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="empty-icon">
                        <FileSearch />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#1C1B18]">
                          Review research
                        </p>
                        <p className="mt-1 text-xs text-[#858076]">
                          Inspect website evidence and qualification findings.
                        </p>
                      </div>
                    </div>
                    <ArrowRight size={18} />
                  </Link>
                </div>
              </div>
            </div>

            <aside className="panel">
              <div className="status-panel">
                <div className="status-topline">
                  <span className="status-label">Current search profile</span>
                  <span className="status-tag">
                    {searchId ? "Search completed" : "Ready"}
                  </span>
                </div>

                <h2 className="status-title">{brief.businessType}</h2>

                <p className="status-description">
                  Targeting {brief.idealCustomer || brief.businessType} in{" "}
                  {brief.location}.
                </p>

                <div className="status-divider" />

                <div className="usage-heading">
                  <span>Search credits</span>
                  <strong>{searchCredits ?? "—"}</strong>
                </div>

                <div className="usage-heading" style={{ marginTop: 16 }}>
                  <span>Research credits</span>
                  <strong>{researchCredits}</strong>
                </div>

                <div className="status-divider" />

                <div className="flex items-center gap-2 text-xs text-[#5C5850]">
                  <TrendingUp size={15} />
                  Evidence-backed prospect intelligence
                </div>
              </div>
            </aside>
          </section>

          <section className="bottom-section">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="page-eyebrow">Research log</p>
                <h2 className="section-heading">Recent findings</h2>
                <p className="section-caption">
                  Your latest successfully researched websites.
                </p>
              </div>

              <Link
                href="/research"
                className="secondary-button inline-flex items-center gap-2"
              >
                View research <ArrowRight size={15} />
              </Link>
            </div>

            <div className="panel" style={{ marginTop: 14 }}>
              {recentResearch.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">
                    <Activity />
                  </div>
                  <h3 className="empty-title">No research activity yet</h3>
                  <p className="empty-description">
                    Discover businesses and research their websites to see
                    evidence-backed findings here.
                  </p>
                  <Link href="/discover" className="primary-button">
                    Find prospects <ArrowRight />
                  </Link>
                </div>
              ) : (
                <div className="panel-body">
                  {recentResearch.map(([leadId, research], index) => (
                    <div
                      key={leadId}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                      style={{
                        borderBottom:
                          index === recentResearch.length - 1
                            ? "none"
                            : "1px solid var(--border-hairline)",
                      }}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1C1B18]">
                          {research.title}
                        </p>
                        <p className="mt-1 text-xs text-[#858076]">
                          {research.url}
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="text-xs text-[#5C5850]">
                          {research.detectedSignals}/
                          {research.totalSignals} signals
                        </span>
                        <span className="text-sm font-semibold text-[#B85028]">
                          {research.gapScore}/100 gap
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
