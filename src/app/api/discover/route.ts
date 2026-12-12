
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const requestSchema = z.object({
  businessType: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(120),
  idealCustomer: z.string().trim().max(300).optional().default(""),
  qualificationCriteria: z.string().trim().max(500).optional().default(""),
  resultLimit: z.coerce.number().int().min(1).max(25).default(10),
});

type OlostepLink = {
  url?: string;
  title?: string;
  description?: string;
};

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.OLOSTEP_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Olostep API key is missing. Add it to .env.local." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please provide a valid business category and location.",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const {
      businessType,
      location,
      idealCustomer,
      qualificationCriteria,
      resultLimit,
    } = parsed.data;

    const queryParts = [
      `Find real ${businessType} businesses in ${location}.`,
      idealCustomer ? `Target profile: ${idealCustomer}.` : "",
      qualificationCriteria
        ? `Look for businesses matching these criteria: ${qualificationCriteria}.`
        : "",
      "Prioritize individual business websites and official business pages.",
      "Return relevant business websites, not directories, articles, job listings, or generic category pages.",
    ].filter(Boolean);

    const query = queryParts.join(" ");

    const response = await fetch(
      "https://api.olostep.com/v1/searches",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          limit: resultLimit,
        }),
        signal: AbortSignal.timeout(60000),
        cache: "no-store",
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      console.error("Olostep API error:", response.status, data);

      return NextResponse.json(
        {
          error:
            response.status === 401
              ? "Olostep rejected the API key. Check your .env.local value."
              : response.status === 429
                ? "Olostep rate limit reached. Please wait before trying again."
                : "Olostep could not complete this search.",
          providerStatus: response.status,
        },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const rawLinks: OlostepLink[] = Array.isArray(data?.result?.links)
      ? data.result.links
      : [];

    const seenUrls = new Set<string>();

    const leads = rawLinks
      .filter(
        (link) =>
          typeof link.url === "string" &&
          isValidHttpUrl(link.url)
      )
      .filter((link) => {
        const normalized = link.url!.replace(/\/+$/, "").toLowerCase();

        if (seenUrls.has(normalized)) return false;

        seenUrls.add(normalized);
        return true;
      })
      .map((link, index) => ({
        id: `${data?.id ?? "search"}-${index}`,
        title: link.title?.trim() || "Untitled search result",
        url: link.url!,
        description: link.description?.trim() || "",
        status: "discovered" as const,
      }));

    return NextResponse.json({
      success: true,
      searchId: data?.id ?? null,
      query,
      leads,
      total: leads.length,
      creditsConsumed:
        typeof data?.credits_consumed === "number"
          ? data.credits_consumed
          : null,
      provider: "Olostep",
    });
  } catch (error) {
    console.error("Discovery route error:", error);

    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");

    return NextResponse.json(
      {
        error: isTimeout
          ? "The search took too long. Please try again."
          : "An unexpected error occurred while discovering prospects.",
      },
      { status: isTimeout ? 504 : 500 }
    );
  }
}
