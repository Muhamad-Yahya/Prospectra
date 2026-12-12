
"use client";

import Link from "next/link";
import {
  Activity,
  Search,
  FileSearch,
  RefreshCw,
  Clock3,
} from "lucide-react";

import WorkspaceShell from "@/components/layout/WorkspaceShell";
import { useScoutIQ } from "@/context/ScoutIQContext";

export default function ActivityPage() {
  const { activity, isHydrated } = useScoutIQ();

  if (!isHydrated) {
    return (
      <WorkspaceShell title="Activity">
        <p className="section-caption">Loading activity...</p>
      </WorkspaceShell>
    );
  }

  const discoveryCount = activity.filter(
    (event) => event.type === "discovery"
  ).length;

  const researchCount = activity.filter(
    (event) => event.type === "research"
  ).length;

  const researchAgainCount = activity.filter(
    (event) => event.type === "research_again"
  ).length;

  function getEventIcon(type: string) {
    switch (type) {
      case "discovery":
        return <Search size={18} />;

      case "research":
        return <FileSearch size={18} />;

      case "research_again":
        return <RefreshCw size={18} />;

      default:
        return <Activity size={18} />;
    }
  }

  return (
    <WorkspaceShell title="Activity">
      <div className="mb-7">
        <p className="page-eyebrow">Workspace history</p>
        <h1 className="page-heading">Activity log</h1>
        <p className="page-description">
          A record of discovery and website research operations
          performed in this workspace.
        </p>
      </div>

      <section className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Total events</div>
          <div className="metric-value">{activity.length}</div>
          <div className="metric-note">Recorded operations</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Lead discoveries</div>
          <div className="metric-value">{discoveryCount}</div>
          <div className="metric-note">Discovery operations</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">First-time research</div>
          <div className="metric-value">{researchCount}</div>
          <div className="metric-note">Initial website investigations</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Repeated research</div>
          <div className="metric-value">{researchAgainCount}</div>
          <div className="metric-note">Updated investigations</div>
        </div>
      </section>

      <section className="panel mt-6">
        <div className="panel-header">
          <p className="page-eyebrow">Recent operations</p>
          <h2 className="section-heading">Workspace timeline</h2>
          <p className="section-caption">
            Up to 100 recent events are saved in this browser.
          </p>
        </div>

        <div className="panel-body">
          {activity.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <Clock3 />
              </div>

              <h3 className="empty-title">No activity recorded yet</h3>

              <p className="empty-description">
                Your discovery and research operations will appear here
                automatically.
              </p>

              <Link href="/discover" className="primary-button">
                <Search size={16} />
                Find leads
              </Link>
            </div>
          ) : (
            <div>
              {activity.map((event, index) => (
                <div
                  key={event.id}
                  className="flex gap-4 border-b border-[#E2DDD5] py-5 last:border-0"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#E2DDD5] bg-[#EFECE6] text-[#B85028]">
                    {getEventIcon(event.type)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#1C1B18]">
                        {event.title}
                      </h3>

                      <span className="status-tag">
                        {event.type === "research_again"
                          ? "Re-research"
                          : event.type === "research"
                            ? "Research"
                            : "Discovery"}
                      </span>
                    </div>

                    <p className="mt-1 text-sm leading-6 text-[#5C5850]">
                      {event.description}
                    </p>

                    <p className="mt-2 text-xs text-[#858076]">
                      {new Date(event.timestamp).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </WorkspaceShell>
  );
}
