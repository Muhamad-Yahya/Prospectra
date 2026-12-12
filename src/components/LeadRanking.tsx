
"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownUp,
  ArrowUpRight,
  Clock3,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import {
  calculateQualification,
  type LeadResearch,
} from "@/lib/qualification";

type Lead = {
  id: string;
  title: string;
  url: string;
  description?: string;
  status?: string;
};

type SearchBrief = {
  businessType: string;
  location: string;
  idealCustomer: string;
  qualificationCriteria: string;
};

type ResearchResult = Omit<LeadResearch, "pageStatus"> & {
  pageStatus: number | null;
};

type Props = {
  leads: Lead[];
  researchResults: Record<string, ResearchResult>;
  brief: SearchBrief;
  onSelectLead: (leadId: string) => void;
};

type RankedLead = {
  lead: Lead;
  score: number;
  priority: "High" | "Medium" | "Low";
  fitScore: number;
  opportunityScore: number;
  confidenceScore: number;
};

type PriorityFilter = "All" | "High" | "Medium" | "Low" | "Pending";

export default function LeadRanking({
  leads,
  researchResults,
  brief,
  onSelectLead,
}: Props) {
  const [filter, setFilter] = useState<PriorityFilter>("All");
  const [sortDescending, setSortDescending] = useState(true);
  const [search, setSearch] = useState("");

  const rankedLeads = useMemo(() => {
    const results: RankedLead[] = leads.map((lead) => {
      const research = researchResults[lead.id];

      if (!research) {
        return {
          lead,
          score: -1,
          priority: "Low",
          fitScore: 0,
          opportunityScore: 0,
          confidenceScore: 0,
        };
      }

      const qualification = calculateQualification({
        lead: {
          title: lead.title,
          description: lead.description,
          url: lead.url,
        },
        research: {
          ...research,
          pageStatus: research.pageStatus ?? 0,
        },
        businessType: brief.businessType,
        location: brief.location,
        idealCustomer: brief.idealCustomer,
        qualificationCriteria: brief.qualificationCriteria,
      });

      return {
        lead,
        score: qualification.priorityScore,
        priority: qualification.priority,
        fitScore: qualification.fitScore,
        opportunityScore: qualification.opportunityScore,
        confidenceScore: qualification.confidenceScore,
      };
    });

    return results.sort((a, b) => {
      if (a.score === -1 && b.score !== -1) return 1;
      if (b.score === -1 && a.score !== -1) return -1;

      return sortDescending
        ? b.score - a.score
        : a.score - b.score;
    });
  }, [leads, researchResults, brief, sortDescending]);

  const filteredLeads = useMemo(() => {
    return rankedLeads.filter((item) => {
      const isPending = item.score === -1;

      const matchesFilter =
        filter === "All" ||
        (filter === "Pending" && isPending) ||
        (!isPending && item.priority === filter);

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        item.lead.title.toLowerCase().includes(searchText) ||
        item.lead.url.toLowerCase().includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [rankedLeads, filter, search]);

  const researchedCount = rankedLeads.filter(
    (item) => item.score !== -1,
  ).length;

  const highCount = rankedLeads.filter(
    (item) => item.score !== -1 && item.priority === "High",
  ).length;

  const mediumCount = rankedLeads.filter(
    (item) => item.score !== -1 && item.priority === "Medium",
  ).length;

  const lowCount = rankedLeads.filter(
    (item) => item.score !== -1 && item.priority === "Low",
  ).length;

  const pendingCount = rankedLeads.length - researchedCount;

  const priorityStyles = {
    High: "bg-[#E8F1EA] text-[#24613D]",
    Medium: "bg-[#F6EFDF] text-[#916016]",
    Low: "bg-[#F1EAE5] text-[#86543B]",
  };

  return (
    <section className="mt-8 border border-[#E2DDD5] bg-[#FCFBF9]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2DDD5] p-5">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1B18]">
            <ArrowDownUp size={17} />
            Lead ranking
          </div>

          <p className="mt-1 text-xs text-[#858076]">
            Prospects ranked by ICP fit and observable digital opportunities.
          </p>
        </div>

        <div className="text-right">
          <p className="text-2xl font-semibold tabular-nums text-[#1C1B18]">
            {researchedCount}
            <span className="text-sm font-normal text-[#858076]">
              /{leads.length}
            </span>
          </p>
          <p className="text-xs text-[#858076]">Researched leads</p>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-px bg-[#E2DDD5] sm:grid-cols-4">
        <Summary label="High priority" value={highCount} />
        <Summary label="Medium priority" value={mediumCount} />
        <Summary label="Low priority" value={lowCount} />
        <Summary label="Pending research" value={pendingCount} />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 border-b border-[#E2DDD5] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SlidersHorizontal size={15} className="text-[#858076]" />

          {(
            ["All", "High", "Medium", "Low", "Pending"] as PriorityFilter[]
          ).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`border px-3 py-1.5 text-xs transition-colors ${
                filter === item
                  ? "border-[#B85028] bg-[#B85028] text-white"
                  : "border-[#E2DDD5] bg-[#FCFBF9] text-[#5C5850] hover:bg-[#EFECE6]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-56">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#858076]"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find a business..."
            className="w-full border border-[#E2DDD5] bg-[#FCFBF9] py-2 pl-9 pr-3 text-xs text-[#1C1B18] outline-none placeholder:text-[#858076] focus:border-[#B85028]"
          />
        </div>
      </div>

      {/* Ranking table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E2DDD5] bg-[#F7F5F0]">
              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#858076]">
                Rank / Business
              </th>

              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#858076]">
                Priority
              </th>

              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#858076]">
                Score
              </th>

              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#858076]">
                ICP fit
              </th>

              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#858076]">
                Opportunity
              </th>

              <th className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-[#858076]">
                Action
              </th>
            </tr>
          </thead>

          <tbody>
            {filteredLeads.map((item, index) => {
              const pending = item.score === -1;

              return (
                <tr
                  key={item.lead.id}
                  className="border-b border-[#E2DDD5] last:border-0 hover:bg-[#F7F5F0]"
                >
                  <td className="px-4 py-4">
                    <div className="flex items-start gap-3">
                      <span className="pt-0.5 font-mono text-xs text-[#858076]">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <div className="min-w-0">
                        <p className="max-w-[260px] truncate text-sm font-semibold text-[#1C1B18]">
                          {item.lead.title}
                        </p>

                        <a
                          href={item.lead.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 block max-w-[260px] truncate text-xs text-[#858076] hover:text-[#B85028]"
                        >
                          {item.lead.url}
                        </a>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    {pending ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#858076]">
                        <Clock3 size={13} />
                        Pending
                      </span>
                    ) : (
                      <span
                        className={`px-2.5 py-1 text-[11px] font-semibold ${priorityStyles[item.priority]}`}
                      >
                        {item.priority}
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-4">
                    {pending ? (
                      <span className="text-xs text-[#858076]">—</span>
                    ) : (
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#1C1B18]">
                        {item.score}/100
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-4">
                    {pending ? (
                      <span className="text-xs text-[#858076]">—</span>
                    ) : (
                      <span className="text-xs tabular-nums text-[#5C5850]">
                        {item.fitScore}/40
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-4">
                    {pending ? (
                      <span className="text-xs text-[#858076]">—</span>
                    ) : (
                      <span className="text-xs tabular-nums text-[#5C5850]">
                        {item.opportunityScore}/40
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-4">
                    <button
                      type="button"
                      onClick={() => onSelectLead(item.lead.id)}
                      disabled={pending}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B85028] hover:text-[#963F1E] disabled:cursor-not-allowed disabled:text-[#B8B2A8]"
                    >
                      {pending ? "Research first" : "View findings"}
                      {!pending && <ArrowUpRight size={13} />}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredLeads.length === 0 && (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[#1C1B18]">
              No matching leads
            </p>
            <p className="mt-1 text-xs text-[#858076]">
              Try changing the filter or search term.
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2DDD5] px-4 py-3">
        <p className="text-xs text-[#858076]">
          Showing {filteredLeads.length} of {leads.length} discovered leads
        </p>

        <button
          type="button"
          onClick={() => setSortDescending((current) => !current)}
          className="text-xs font-medium text-[#5C5850] hover:text-[#B85028]"
        >
          {sortDescending ? "Highest score first" : "Lowest score first"}
        </button>
      </div>
    </section>
  );
}

function Summary({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="bg-[#FCFBF9] p-4">
      <p className="text-[11px] text-[#858076]">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums text-[#1C1B18]">
        {value}
      </p>
    </div>
  );
}
