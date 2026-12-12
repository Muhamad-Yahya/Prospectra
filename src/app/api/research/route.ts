
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const requestSchema = z.object({
  url: z.string().trim().min(1).max(2048),
  title: z.string().max(500).optional(),
  description: z.string().max(10000).optional(),
});

function normalizeWebsiteUrl(value: string): string | null {
  const cleaned = value.trim();

  if (!cleaned) return null;

  const withProtocol = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : `https://${cleaned}`;

  try {
    const parsed = new URL(withProtocol);

    if (
      !["http:", "https:"].includes(parsed.protocol) ||
      !parsed.hostname.includes(".") ||
      parsed.hostname === "localhost" ||
      parsed.hostname.endsWith(".local") ||
      parsed.hostname.endsWith(".internal")
    ) {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

type Signal = {
  label: string;
  found: boolean;
  evidence: string | null;
};

function findEvidence(
  text: string,
  label: string,
  patterns: RegExp[]
): Signal {
  for (const pattern of patterns) {
    const match = pattern.exec(text);

    if (match?.[0]) {
      const start = Math.max(0, match.index - 65);
      const end = Math.min(text.length, match.index + match[0].length + 90);
      const excerpt = text
        .slice(start, end)
        .replace(/\s+/g, " ")
        .trim();

      return {
        label,
        found: true,
        evidence: excerpt,
      };
    }
  }

  return {
    label,
    found: false,
    evidence: null,
  };
}

function calculateSignals(markdown: string): Signal[] {
  const text = markdown.slice(0, 50000);

  return [
    findEvidence(text, "Phone number", [
      /(?:\+?\d[\d\s().-]{7,}\d)/g,
    ]),
    findEvidence(text, "Email address", [
      /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    ]),
    findEvidence(text, "Online booking or reservations", [
      /\b(book a table|book now|reservations?|reserve a table|online booking)\b/gi,
    ]),
    findEvidence(text, "Menu or product offering", [
      /\b(menu|our dishes|food menu|our products|services offered)\b/gi,
    ]),
    findEvidence(text, "Location or address", [
      /\b(address|located at|visit us|find us|directions)\b/gi,
    ]),
    findEvidence(text, "Social media presence", [
      /\b(instagram|facebook|tiktok|youtube|linkedin)\b/gi,
    ]),
    findEvidence(text, "Call to action", [
      /\b(contact us|get in touch|order online|call us|enquire now|request a quote)\b/gi,
    ]),
  ];
}

function calculateGapScore(signals: Signal[]) {
  const detected = signals.filter((signal) => signal.found).length;
  const total = signals.length;

  return Math.round(((total - detected) / total) * 100);
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.OLOSTEP_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Olostep API key is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid research request.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const url = normalizeWebsiteUrl(parsed.data.url);

    if (!url) {
      return NextResponse.json(
        { error: "A valid website URL is required.", received: parsed.data.url },
        { status: 400 }
      );
    }

    const { title, description } = parsed.data;

    const response = await fetch("https://api.olostep.com/v1/scrapes", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url_to_scrape: url,
        formats: ["markdown"],
      }),
      signal: AbortSignal.timeout(90000),
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      console.error("Olostep scrape error:", response.status, data);

      return NextResponse.json(
        {
          error:
            response.status === 401
              ? "Olostep rejected the API key."
              : response.status === 429
                ? "Olostep rate limit reached. Try again later."
                : "Olostep could not scrape this website.",
          providerStatus: response.status,
        },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const markdown =
      typeof data?.result?.markdown_content === "string"
        ? data.result.markdown_content
        : "";

    const pageStatus =
      typeof data?.result?.page_metadata?.status_code === "number"
        ? data.result.page_metadata.status_code
        : null;

    if (!markdown.trim()) {
      return NextResponse.json(
        {
          error:
            "The scrape completed but no Markdown content was returned. The page may block extraction or contain very little readable text.",
          pageStatus,
          creditsConsumed:
            typeof data?.credits_consumed === "number"
              ? data.credits_consumed
              : null,
        },
        { status: 422 }
      );
    }

    const signals = calculateSignals(markdown);
    const gapScore = calculateGapScore(signals);

    const foundCount = signals.filter((signal) => signal.found).length;

    return NextResponse.json({
      success: true,
      research: {
        url,
        title: title || data?.result?.page_metadata?.title || url,
        description,
        pageStatus,
        contentLength: markdown.length,
        preview: markdown.slice(0, 1800),
        signals,
        gapScore,
        detectedSignals: foundCount,
        totalSignals: signals.length,
        interpretation:
          "This score measures signals not detected in the scraped page content. It is a homepage-level research indicator, not a verified measure of business quality or the absence of features across the entire website.",
        researchedAt: new Date().toISOString(),
      },
      scrapeId: data?.id ?? null,
      creditsConsumed:
        typeof data?.credits_consumed === "number"
          ? data.credits_consumed
          : null,
      provider: "Olostep",
    });
  } catch (error) {
    console.error("Research route error:", error);

    const timeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");

    return NextResponse.json(
      {
        error: timeout
          ? "Website research timed out. Try another website."
          : "An unexpected error occurred during website research.",
      },
      { status: timeout ? 504 : 500 }
    );
  }
}
