
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Search } from "lucide-react";
import LeadRanking from "@/components/LeadRanking";
import WorkspaceShell from "@/components/layout/WorkspaceShell";
import { useScoutIQ } from "@/context/ScoutIQContext";

export default function LeadsPage() {
  const router = useRouter();
  const { leads, researchResults, brief, isHydrated } = useScoutIQ();

  if (!isHydrated) {
    return (
      <WorkspaceShell title="Lead Database">
        <p className="section-caption">Loading your lead database...</p>
      </WorkspaceShell>
    );
  }

  const researchedCount = Object.keys(researchResults).length;

  return (
    <WorkspaceShell title="Lead Database">
      <section>
        <p className="page-eyebrow">02 / Prospect management</p>
        <h1 className="page-heading">Lead database.</h1>
        <p className="page-description">
          Browse discovered businesses, review their research status, and
          prioritize prospects using evidence-backed qualification scores.
        </p>
      </section>

      <section className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Total prospects</div>
          <div className="metric-value">{leads.length}</div>
          <div className="metric-note">Businesses discovered</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Researched</div>
          <div className="metric-value">{researchedCount}</div>
          <div className="metric-note">Successfully researched websites</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Awaiting research</div>
          <div className="metric-value">
            {Math.max(0, leads.length - researchedCount)}
          </div>
          <div className="metric-note">Prospects not yet researched</div>
        </div>
      </section>

      {leads.length === 0 ? (
        <section className="panel">
          <div className="empty-state">
            <div className="empty-icon">
              <Building2 />
            </div>
            <h2 className="empty-title">Your database is empty</h2>
            <p className="empty-description">
              Discover businesses first. Your results will automatically
              appear here.
            </p>
            <Link href="/discover" className="primary-button">
              <Search />
              Find prospects
            </Link>
          </div>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-header">
            <p className="page-eyebrow">Prospect intelligence</p>
            <h2 className="section-heading">Ranked prospects</h2>
            <p className="section-caption">
              Current search profile: {brief.businessType} in {brief.location}.
              Unresearched prospects remain pending until evidence is available.
            </p>
          </div>

          <div className="panel-body">
            <LeadRanking
              leads={leads}
              researchResults={researchResults}
              brief={brief}
              onSelectLead={(leadId) => {
                router.push(`/leads/${encodeURIComponent(leadId)}`);
              }}
            />
          </div>
        </section>
      )}
    </WorkspaceShell>
  );
}
