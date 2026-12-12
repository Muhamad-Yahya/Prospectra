
import type { QualificationResult } from "@/lib/qualification";

type ExportLead = {
  id: string;
  title: string;
  url: string;
  description?: string;
  status?: string;
};

type ExportResearch = {
  pageStatus?: number | null;
  gapScore?: number;
  detectedSignals?: number;
  totalSignals?: number;
  signals?: Array<{
    label: string;
    found: boolean;
  }>;
};

type ExportProps = {
  leads: ExportLead[];
  researchResults: Record<string, ExportResearch>;
  qualifications: Record<string, QualificationResult>;
  location: string;
};

function escapeCsv(value: unknown): string {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export function exportLeadsToCsv({
  leads,
  researchResults,
  qualifications,
  location,
}: ExportProps) {
  if (!leads.length) return;

  const headers = [
    "Business",
    "Website",
    "Location",
    "Priority",
    "Qualification Score",
    "ICP Fit Score",
    "Digital Opportunity Score",
    "Evidence Confidence",
    "Digital Maturity",
    "Detected Signals",
    "Total Signals",
    "Missing Signals",
    "Page Status",
    "Research Status",
  ];

  const rows = leads.map((lead) => {
    const research = researchResults[lead.id];
    const qualification = qualifications[lead.id];

    const missingSignals =
      research?.signals
        ?.filter((signal) => !signal.found)
        .map((signal) => signal.label)
        .join("; ") ?? "";

    return [
      lead.title,
      lead.url,
      location,
      qualification?.priority ?? "Pending",
      qualification?.priorityScore ?? "",
      qualification?.fitScore ?? "",
      qualification?.opportunityScore ?? "",
      qualification?.confidenceScore ?? "",
      research?.gapScore != null
        ? 100 - research.gapScore
        : "",
      research?.detectedSignals ?? "",
      research?.totalSignals ?? "",
      missingSignals,
      research?.pageStatus ?? "",
      research ? "Researched" : "Pending",
    ];
  });

  const csv = [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `prospectra-prospects-${new Date()
    .toISOString()
    .slice(0, 10)}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
