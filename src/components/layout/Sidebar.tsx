
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Building2,
  FileSearch,
  LayoutDashboard,
  Search,
} from "lucide-react";
import { useScoutIQ } from "@/context/ScoutIQContext";

const navigation = [
  {
    label: "Overview",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Find Leads",
    href: "/discover",
    icon: Search,
  },
  {
    label: "Lead Database",
    href: "/leads",
    icon: Building2,
  },
  {
    label: "Research",
    href: "/research",
    icon: FileSearch,
  },
  {
    label: "Activity",
    href: "/activity",
    icon: Activity,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  const { searchCredits, researchCredits } = useScoutIQ();

  return (
    <aside className="sidebar">
      <Link href="/" className="brand">
        <div className="brand-mark">P</div>

        <div>
          <div className="brand-name">Prospectra</div>
          <div className="brand-caption">Prospect intelligence</div>
        </div>
      </Link>

      <div>
        <p className="nav-label">Workspace</p>

        <nav className="nav-list" aria-label="Main navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item ${isActive ? "active" : ""}`}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div className="usage-panel">
          <div className="usage-heading">
            <span>Search credits</span>
            <span>{searchCredits ?? "—"}</span>
          </div>

          <div className="usage-caption">
            {searchCredits === null
              ? "Run discovery to see reported search usage."
              : "Credits reported by Olostep for the last search."}
          </div>

          <div className="usage-track">
            <div className="usage-fill" />
          </div>

          <div
            className="usage-heading"
            style={{ marginTop: 13 }}
          >
            <span>Research credits</span>
            <span>{researchCredits}</span>
          </div>

          <div className="usage-caption">
            Total reported website research usage.
          </div>
        </div>

        <div className="sidebar-footer">
          Prospectra · Powered by Olostep
        </div>
      </div>
    </aside>
  );
}
