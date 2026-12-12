
"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CircleHelp,
  Target,
} from "lucide-react";

import {
  calculateQualification,
  type LeadResearch,
  type QualificationBreakdownItem,
} from "@/lib/qualification";

type Props = {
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

export default function LeadQualification({
  lead,
  research,
  businessType,
  location,
  idealCustomer = "",
  qualificationCriteria = "",
}: Props) {
  const result = useMemo(
    () =>
      calculateQualification({
        lead,
        research,
        businessType,
        location,
        idealCustomer,
        qualificationCriteria,
      }),
    [
      lead,
      research,
      businessType,
      location,
      idealCustomer,
      qualificationCriteria,
    ],
  );

  const priorityStyles = {
    High: "bg-[#E8F1EA] text-[#24613D]",
    Medium: "bg-[#F6EFDF] text-[#916016]",
    Low: "bg-[#F1EAE5] text-[#86543B]",
  };

  const breakdownGroups = [
    {
      title: "ICP fit",
      description: "How closely this prospect matches your target customer.",
      category: "ICP fit",
    },
    {
      title: "Digital opportunity",
      description: "Website gaps that may represent potential opportunities.",
      category: "Digital opportunity",
    },
    {
      title: "Evidence confidence",
      description: "How much reliable page-level evidence was available.",
      category: "Evidence confidence",
    },
  ] as const;

  return (
    <section className="mt-6 border border-[#E2DDD5] bg-[#FCFBF9]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2DDD5] p-5">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1B18]">
            <Target size={17} />
            Lead qualification
          </div>

          <p className="mt-1 text-xs text-[#858076]">
            Evidence-based prioritization · Rule-based analysis
          </p>
        </div>

        <span
          className={`px-3 py-1.5 text-xs font-semibold ${priorityStyles[result.priority]}`}
        >
          {result.priority} priority
        </span>
      </div>

      {/* Main metrics */}
      <div className="grid grid-cols-2 gap-px bg-[#E2DDD5] sm:grid-cols-4">
        <Metric
          label="Priority score"
          value={`${result.priorityScore}/100`}
          emphasize
        />

        <Metric label="ICP fit" value={`${result.fitScore}/40`} />

        <Metric
          label="Opportunity"
          value={`${result.opportunityScore}/40`}
        />

        <Metric
          label="Evidence confidence"
          value={`${result.confidenceScore}/20`}
        />
      </div>

      <div className="space-y-6 p-5">
        {/* Priority bar */}
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-[#5C5850]">
              Lead priority
            </span>

            <span className="font-semibold tabular-nums text-[#1C1B18]">
              {result.priorityScore}%
            </span>
          </div>

          <div
            className="h-2 overflow-hidden bg-[#EFECE6]"
            role="progressbar"
            aria-label="Lead priority score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={result.priorityScore}
          >
            <div
              className="h-full bg-[#B85028] transition-all duration-500"
              style={{ width: `${result.priorityScore}%` }}
            />
          </div>

          <p className="mt-2 text-xs leading-5 text-[#858076]">
            Priority is calculated using ICP fit and digital opportunity.
            Evidence confidence is reported separately.
          </p>
        </div>

        {/* Digital maturity */}
        <div className="border border-[#E2DDD5] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#1C1B18]">
                Digital maturity
              </h3>

              <p className="mt-1 text-xs text-[#858076]">
                Website signals detected in the scraped page
              </p>
            </div>

            <span className="text-xl font-semibold tabular-nums text-[#1C1B18]">
              {result.digitalMaturityScore}%
            </span>
          </div>

          <div className="mt-3 h-2 overflow-hidden bg-[#EFECE6]">
            <div
              className="h-full bg-[#1E6B4B] transition-all duration-500"
              style={{ width: `${result.digitalMaturityScore}%` }}
            />
          </div>

          <p className="mt-2 text-xs text-[#858076]">
            {research.detectedSignals} of {research.totalSignals} website
            signals detected. This indicates observed website features,
            not an overall business-quality rating.
          </p>
        </div>

        {/* Evidence-backed score breakdown */}
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[#1C1B18]">
              Qualification breakdown
            </h3>
            <p className="mt-1 text-xs leading-5 text-[#858076]">
              Three separate dimensions explain why this prospect received its score.
            </p>
          </div>

          {breakdownGroups.map((group, index) => {
            const items = result.scoreBreakdown.filter(
              (item) => item.category === group.category,
            );

            const earned = items.reduce(
              (total, item) => total + item.points,
              0,
            );

            const maximum = items.reduce(
              (total, item) => total + item.maxPoints,
              0,
            );

            const sectionStyles = [
              {
                number: "01",
                accent: "#315C48",
                background: "#EDF3EE",
                label: "CUSTOMER MATCH",
              },
              {
                number: "02",
                accent: "#B85028",
                background: "#F7EEE8",
                label: "GROWTH POTENTIAL",
              },
              {
                number: "03",
                accent: "#59677B",
                background: "#EEF0F3",
                label: "RESEARCH QUALITY",
              },
            ];

            const style = sectionStyles[index];

            return (
              <div
                key={group.category}
                className="overflow-hidden border border-[#E2DDD5] bg-[#FCFBF9]"
              >
                {/* Distinct category heading */}
                <div
                  className="border-b border-[#E2DDD5] p-4"
                  style={{ backgroundColor: style.background }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-9 w-9 items-center justify-center text-xs font-bold"
                        style={{
                          backgroundColor: "#FCFBF9",
                          color: style.accent,
                        }}
                      >
                        {style.number}
                      </span>

                      <div>
                        <p
                          className="text-[10px] font-bold tracking-[0.12em]"
                          style={{ color: style.accent }}
                        >
                          {style.label}
                        </p>

                        <h4 className="mt-1 text-sm font-semibold text-[#1C1B18]">
                          {group.title}
                        </h4>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-semibold tabular-nums text-[#1C1B18]">
                        {earned}
                        <span className="text-sm text-[#858076]">
                          /{maximum}
                        </span>
                      </p>
                      <p className="text-[10px] text-[#858076]">
                        Points earned
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-5 text-[#5C5850]">
                    {group.description}
                  </p>

                  <div className="mt-3 h-1.5 overflow-hidden bg-white/70">
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        width: `${maximum > 0 ? (earned / maximum) * 100 : 0}%`,
                        backgroundColor: style.accent,
                      }}
                    />
                  </div>
                </div>

                {/* Individual scoring criteria */}
                <div className="divide-y divide-[#E2DDD5]">
                  {items.map((item) => (
                    <BreakdownRow key={item.id} item={item} />
                  ))}

                  {items.length === 0 && (
                    <p className="p-4 text-xs text-[#858076]">
                      No scoring criteria available for this category.
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          <div className="border-l-2 border-[#B85028] bg-[#F7F5F0] p-3">
            <p className="text-xs leading-5 text-[#5C5850]">
              <strong>How to interpret:</strong> A gap means a signal was checked
              but not found on the scraped page. Unverified means there was
              insufficient evidence to assess it. Neither proves that the
              business lacks that feature elsewhere.
            </p>
          </div>
        </div>

        {/* Strengths and opportunities */}
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#1C1B18]">
              <CheckCircle2 size={16} className="text-[#1E6B4B]" />
              Observed strengths
            </h3>

            {result.strengths.length > 0 ? (
              <ul className="space-y-2">
                {result.strengths.map((item, index) => (
                  <li
                    key={index}
                    className="text-sm leading-6 text-[#5C5850]"
                  >
                    <span className="mr-2 text-[#1E6B4B]">+</span>
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#858076]">
                No strengths were confirmed from the available evidence.
              </p>
            )}
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#1C1B18]">
              <ArrowUpRight size={16} className="text-[#B85028]" />
              Potential opportunities
            </h3>

            {result.opportunities.length > 0 ? (
              <ul className="space-y-2">
                {result.opportunities.map((item, index) => (
                  <li
                    key={index}
                    className="text-sm leading-6 text-[#5C5850]"
                  >
                    <span className="mr-2 text-[#B85028]">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#858076]">
                No gaps were detected among the website signals checked.
              </p>
            )}
          </div>
        </div>

        {/* Verification notes */}
        {result.limitations.length > 0 && (
          <div className="border border-[#E2DDD5] bg-[#F7F5F0] p-4">
            <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#5C5850]">
              <AlertTriangle size={15} />
              Verification notes
            </h3>

            <ul className="space-y-2">
              {result.limitations.map((item, index) => (
                <li
                  key={index}
                  className="text-xs leading-5 text-[#858076]"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Scoring explanation */}
        <div className="border-t border-[#E2DDD5] pt-4">
          <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#5C5850]">
            <CircleHelp size={15} />
            Scoring explanation
          </h3>

          <ul className="space-y-2">
            {result.reasons.map((reason, index) => (
              <li
                key={index}
                className="text-xs leading-5 text-[#858076]"
              >
                {reason}
              </li>
            ))}
          </ul>

          <p className="mt-3 text-xs leading-5 text-[#858076]">
            Prospectra uses deterministic rules and extracted website evidence.
            The priority score does not predict purchase intent, financial
            condition, or willingness to buy. Missing signals may exist
            elsewhere on the website.
          </p>
        </div>
      </div>
    </section>
  );
}

function BreakdownRow({
  item,
}: {
  item: QualificationBreakdownItem;
}) {
  const statusStyles: Record<
    QualificationBreakdownItem["status"],
    string
  > = {
    detected: "bg-[#E8F1EA] text-[#24613D]",
    gap: "bg-[#F6EFDF] text-[#916016]",
    partial: "bg-[#F1EAE5] text-[#86543B]",
    unverified: "bg-[#EFECE6] text-[#6D685F]",
    "not-applicable": "bg-[#EFECE6] text-[#6D685F]",
  };

  const statusLabels: Record<
    QualificationBreakdownItem["status"],
    string
  > = {
    detected: "Detected",
    gap: "Gap",
    partial: "Partial",
    unverified: "Unverified",
    "not-applicable": "Not applicable",
  };

  return (
    <div className="p-4 transition-colors hover:bg-[#F7F5F0]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#1C1B18]">
            {item.label}
          </span>

          <span
            className={`px-2 py-1 text-[10px] font-semibold ${statusStyles[item.status]}`}
          >
            {statusLabels[item.status]}
          </span>
        </div>

        <span className="text-xs font-semibold tabular-nums text-[#1C1B18]">
          {item.points}/{item.maxPoints} pts
        </span>
      </div>

      <p className="mt-2 text-xs leading-5 text-[#5C5850]">
        {item.explanation}
      </p>

      {item.evidence ? (
        <div className="mt-3 border border-[#E2DDD5] bg-white p-3">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[#858076]">
            Website evidence
          </p>
          <p className="break-words text-xs leading-5 text-[#5C5850]">
            {item.evidence}
          </p>
        </div>
      ) : item.status === "gap" ? (
        <p className="mt-2 text-xs italic text-[#858076]">
          No matching evidence was found on the scraped page.
        </p>
      ) : item.status === "unverified" ? (
        <p className="mt-2 text-xs italic text-[#858076]">
          Insufficient evidence to verify this criterion.
        </p>
      ) : null}
    </div>
  );
}

function Metric({
  label,
  value,
  emphasize = false,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div className="bg-[#FCFBF9] p-4">
      <p className="text-[11px] text-[#858076]">{label}</p>

      <p
        className={`mt-1 text-xl font-semibold tabular-nums ${
          emphasize ? "text-[#B85028]" : "text-[#1C1B18]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
