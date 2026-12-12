
export type ResearchSignal = {
  label: string;
  found: boolean;
  evidence: string | null;
};

export type LeadResearch = {
  url: string;
  title?: string;
  description?: string;
  pageStatus: number;
  contentLength: number;
  preview: string;
  signals: ResearchSignal[];
  gapScore: number;
  detectedSignals: number;
  totalSignals: number;
};

export type QualificationInput = {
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

export type QualificationResult = {
  priorityScore: number;
  priority: "High" | "Medium" | "Low";
  fitScore: number;
  opportunityScore: number;
  confidenceScore: number;
  digitalMaturityScore: number;
  strengths: string[];
  opportunities: string[];
  reasons: string[];
  limitations: string[];
  scoreBreakdown: QualificationBreakdownItem[];
};

export type QualificationBreakdownItem = {
  id: string;
  category: "ICP fit" | "Digital opportunity" | "Evidence confidence";
  label: string;
  points: number;
  maxPoints: number;
  status: "detected" | "gap" | "partial" | "unverified" | "not-applicable";
  explanation: string;
  evidence: string | null;
};

const INDUSTRY_ALIASES: Record<string, string[]> = {
  restaurant: [
    "restaurant",
    "restaurants",
    "cafe",
    "cafes",
    "coffee",
    "steakhouse",
    "burger",
    "burgers",
    "pizza",
    "pizzeria",
    "diner",
    "bistro",
    "eatery",
    "food",
    "grill",
    "steak",
  ],
  hotel: [
    "hotel",
    "hotels",
    "resort",
    "resorts",
    "guesthouse",
    "hostel",
    "lodging",
  ],
  retail: [
    "retail",
    "shop",
    "shops",
    "store",
    "stores",
    "boutique",
    "showroom",
    "supermarket",
  ],
  healthcare: [
    "clinic",
    "clinics",
    "hospital",
    "hospitals",
    "dentist",
    "dental",
    "medical",
    "healthcare",
  ],
  education: [
    "school",
    "schools",
    "academy",
    "academies",
    "college",
    "university",
    "institute",
    "education",
  ],
};

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this",
  "are", "was", "were", "has", "have", "its", "their",
  "your", "our", "business", "businesses", "company",
  "companies", "based", "looking", "need", "needs",
  "should", "could", "would", "located", "local",
  "near", "best", "good", "online", "presence",
  "website", "websites", "weak", "outdated",
  "no", "or", "a", "an", "to", "of", "in",
]);

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/https?:\/\//g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getWords(value: string): string[] {
  return normalize(value)
    .split(" ")
    .filter(
      (word) =>
        word.length > 2 &&
        !STOP_WORDS.has(word),
    );
}

function getSignalRecord(
  signals: ResearchSignal[],
  label: string,
): ResearchSignal | undefined {
  return signals.find(
    (signal) =>
      signal.label.toLowerCase() === label.toLowerCase(),
  );
}

function extractEvidence(
  preview: string,
  terms: string[],
): string | null {
  for (const term of terms) {
    const index = preview.toLowerCase().indexOf(term.toLowerCase());

    if (index === -1) continue;

    const start = Math.max(0, index - 65);
    const end = Math.min(preview.length, index + term.length + 100);

    return preview
      .slice(start, end)
      .replace(/\s+/g, " ")
      .trim();
  }

  return null;
}

function getIndustryKeywords(businessType: string): string[] {
  const type = normalize(businessType);

  const matchingGroup = Object.entries(INDUSTRY_ALIASES).find(
    ([key, aliases]) =>
      type.includes(key) ||
      aliases.some((alias) => type.includes(alias)),
  );

  return matchingGroup
    ? matchingGroup[1]
    : getWords(businessType);
}

function hasPhrase(
  evidence: string,
  phrase: string,
): boolean {
  const normalizedEvidence = ` ${normalize(evidence)} `;
  const normalizedPhrase = ` ${normalize(phrase)} `;

  return (
    normalizedPhrase.trim().length > 0 &&
    normalizedEvidence.includes(normalizedPhrase)
  );
}

function matchKeywords(
  target: string,
  evidence: string,
): string[] {
  const evidenceWords = new Set(getWords(evidence));

  return [...new Set(getWords(target))].filter(
    (word) => evidenceWords.has(word),
  );
}

export function calculateQualification(
  input: QualificationInput,
): QualificationResult {
  const {
    lead,
    research,
    businessType,
    location,
    idealCustomer = "",
    qualificationCriteria = "",
  } = input;

  const evidence = [
    lead.title,
    lead.description ?? "",
    research.title ?? "",
    research.description ?? "",
    research.preview ?? "",
  ].join(" ");

  const normalizedEvidence = normalize(evidence);
  const signals = research.signals ?? [];

  const strengths: string[] = [];
  const opportunities: string[] = [];
  const reasons: string[] = [];
  const limitations: string[] = [];

  // ------------------------------------------------
  // 1. INDUSTRY FIT: 20 POINTS
  // ------------------------------------------------

  const industryKeywords = getIndustryKeywords(businessType);

  const matchedIndustry = industryKeywords.filter(
    (keyword) => hasPhrase(normalizedEvidence, keyword),
  );

  let industryScore = 0;

  if (matchedIndustry.length >= 2) {
    industryScore = 20;
    strengths.push(
      `Industry relevance supported by: ${matchedIndustry.slice(0, 4).join(", ")}.`,
    );
  } else if (matchedIndustry.length === 1) {
    industryScore = 14;
    strengths.push(
      `Some industry relevance found through "${matchedIndustry[0]}".`,
    );
  } else {
    limitations.push(
      `The scraped content does not clearly confirm the target industry: ${businessType}.`,
    );
  }

  // ------------------------------------------------
  // 2. LOCATION FIT: 10 POINTS
  // ------------------------------------------------

  const locationFound = location.trim()
    ? hasPhrase(normalizedEvidence, location)
    : false;

  const locationScore = locationFound ? 10 : 0;

  if (locationFound) {
    strengths.push(
      `The requested location "${location}" appears in the available content.`,
    );
  } else {
    limitations.push(
      `The requested location "${location}" was not confirmed in the scraped content.`,
    );
  }

  // ------------------------------------------------
  // 3. IDEAL CUSTOMER FIT: 10 POINTS
  // ------------------------------------------------

  let idealCustomerScore = 0;

  if (idealCustomer.trim()) {
    const matchedTerms = matchKeywords(
      idealCustomer,
      evidence,
    );

    if (matchedTerms.length >= 2) {
      idealCustomerScore = 10;
      strengths.push(
        `Target-customer keywords found: ${matchedTerms.slice(0, 4).join(", ")}.`,
      );
    } else if (matchedTerms.length === 1) {
      idealCustomerScore = 5;
      reasons.push(
        `Limited target-customer evidence: "${matchedTerms[0]}".`,
      );
    } else {
      limitations.push(
        "The ideal-customer description could not be sufficiently verified from the scraped content.",
      );
    }
  } else {
    limitations.push(
      "No additional ideal-customer profile was supplied.",
    );
  }

  const fitScore =
    industryScore + locationScore + idealCustomerScore;

  // ------------------------------------------------
  // 4. DIGITAL OPPORTUNITY: 40 POINTS
  // ------------------------------------------------

  const phoneSignal = getSignalRecord(signals, "Phone number");
  const emailSignal = getSignalRecord(signals, "Email address");
  const bookingSignal = getSignalRecord(
    signals,
    "Online booking or reservations",
  );
  const offeringSignal = getSignalRecord(
    signals,
    "Menu or product offering",
  );
  const addressSignal = getSignalRecord(
    signals,
    "Location or address",
  );
  const socialSignal = getSignalRecord(
    signals,
    "Social media presence",
  );
  const ctaSignal = getSignalRecord(signals, "Call to action");

  const hasPhone = phoneSignal?.found ?? false;
  const hasEmail = emailSignal?.found ?? false;
  const hasBooking = bookingSignal?.found ?? false;
  const hasOffering = offeringSignal?.found ?? false;
  const hasAddress = addressSignal?.found ?? false;
  const hasSocial = socialSignal?.found ?? false;
  const hasCTA = ctaSignal?.found ?? false;

  let opportunityScore = 0;

  let contactOpportunityScore = 0;
  let bookingOpportunityScore = 0;
  let offeringOpportunityScore = 0;
  let addressOpportunityScore = 0;
  let socialOpportunityScore = 0;
  let ctaOpportunityScore = 0;

  // Contact accessibility: maximum 10
  if (phoneSignal && emailSignal) {
    if (!hasPhone && !hasEmail) {
      contactOpportunityScore = 10;
      opportunities.push(
        "Neither a phone number nor an email address was detected.",
      );
    } else if (!hasPhone) {
      contactOpportunityScore = 3;
      opportunities.push(
        "No phone number was detected in the scraped page.",
      );
    } else if (!hasEmail) {
      contactOpportunityScore = 1;
      opportunities.push(
        "No email address was detected in the scraped page.",
      );
    } else {
      strengths.push(
        "Both phone and email contact signals were detected.",
      );
    }
  } else {
    limitations.push(
      "Contact signals were not fully available, so contact opportunity could not be reliably scored.",
    );
  }

  opportunityScore += contactOpportunityScore;

  // Booking: maximum 8
  const normalizedBusinessType = normalize(businessType);

  const bookingRelevant =
    /restaurant|cafe|hotel|healthcare|clinic|salon|spa/.test(
      normalizedBusinessType,
    );

  if (bookingRelevant && bookingSignal) {
    if (!hasBooking) {
      bookingOpportunityScore = 8;
      opportunities.push(
        "No online booking or reservation signal was detected.",
      );
    } else {
      strengths.push(
        "An online booking or reservation path was detected.",
      );
    }
  } else if (bookingSignal?.found) {
    strengths.push(
      "An online booking or reservation path was detected.",
    );
  } else if (bookingRelevant) {
    limitations.push(
      "Booking information was not available for verification.",
    );
  }

  opportunityScore += bookingOpportunityScore;

  // Offering: maximum 7
  if (offeringSignal) {
    if (!hasOffering) {
      offeringOpportunityScore = 7;
      opportunities.push(
        "A clear menu, product, or service offering was not detected.",
      );
    } else {
      strengths.push(
        "A menu, product, or service offering was detected.",
      );
    }
  } else {
    limitations.push(
      "Offering information was not available for verification.",
    );
  }

  opportunityScore += offeringOpportunityScore;

  // Address: maximum 5
  if (addressSignal) {
    if (!hasAddress) {
      addressOpportunityScore = 5;
      opportunities.push(
        "No clear business address or location signal was detected.",
      );
    } else {
      strengths.push(
        "A location or address signal was detected.",
      );
    }
  } else {
    limitations.push(
      "Address information was not available for verification.",
    );
  }

  opportunityScore += addressOpportunityScore;

  // Social media: maximum 4
  if (socialSignal) {
    if (!hasSocial) {
      socialOpportunityScore = 4;
      opportunities.push(
        "No social media links were detected in the scraped content.",
      );
    } else {
      strengths.push(
        "Social media links were detected.",
      );
    }
  } else {
    limitations.push(
      "Social media information was not available for verification.",
    );
  }

  opportunityScore += socialOpportunityScore;

  // Calls to action: maximum 6
  if (ctaSignal) {
    if (!hasCTA) {
      ctaOpportunityScore = 6;
      opportunities.push(
        "A clear call to action was not detected.",
      );
    } else {
      strengths.push(
        "A call to action was detected.",
      );
    }
  } else {
    limitations.push(
      "Call-to-action information was not available for verification.",
    );
  }

  opportunityScore += ctaOpportunityScore;

  // ------------------------------------------------
  // 5. EVIDENCE CONFIDENCE: 20 POINTS
  // ------------------------------------------------

  let confidenceScore = 0;

  const httpConfidencePoints =
    research.pageStatus >= 200 &&
    research.pageStatus < 300
      ? 10
      : 0;

  const contentConfidencePoints =
    research.contentLength >= 2000
      ? 10
      : research.contentLength >= 500
        ? 5
        : 0;

  confidenceScore =
    httpConfidencePoints + contentConfidencePoints;

  if (httpConfidencePoints === 0) {
    limitations.push(
      "The website did not return a successful HTTP response.",
    );
  }

  if (research.contentLength >= 500 && research.contentLength < 2000) {
    limitations.push(
      "The extracted page content is limited. Some website signals may not have been captured.",
    );
  } else if (research.contentLength < 500) {
    limitations.push(
      "Very little page content was extracted. Verify this lead manually before relying on its findings.",
    );
  }

  // ------------------------------------------------
  // 6. DIGITAL MATURITY: SEPARATE INDICATOR
  // ------------------------------------------------

  const detectedSignals = signals.filter(
    (signal) => signal.found,
  ).length;

  const totalSignals = signals.length;

  const digitalMaturityScore =
    totalSignals > 0
      ? Math.round((detectedSignals / totalSignals) * 100)
      : 0;

  // ------------------------------------------------
  // 7. ADDITIONAL QUALIFICATION CRITERIA
  // ------------------------------------------------

  if (qualificationCriteria.trim()) {
    const criteriaTerms = matchKeywords(
      qualificationCriteria,
      evidence,
    );

    if (criteriaTerms.length >= 2) {
      reasons.push(
        `Some additional criteria keywords were found: ${criteriaTerms.slice(0, 4).join(", ")}.`,
      );
    } else {
      limitations.push(
        "The additional qualification criteria could not be sufficiently verified from the scraped content. This includes claims such as outdated website design or weak online presence.",
      );
    }
  }

  // ------------------------------------------------
  // 8. FINAL PRIORITY
  // ------------------------------------------------

  // Fit and opportunity determine priority.
  // Evidence confidence is displayed separately and
  // does not artificially inflate the lead's priority.

  const priorityScore = Math.round(
    (fitScore / 40) * 40 +
    (opportunityScore / 40) * 60,
  );

  const priority: QualificationResult["priority"] =
    priorityScore >= 70
      ? "High"
      : priorityScore >= 40
        ? "Medium"
        : "Low";

  reasons.unshift(
    `ICP fit: ${fitScore}/40. Digital opportunity: ${opportunityScore}/40. Evidence confidence: ${confidenceScore}/20.`,
  );

  const matchedIdealTerms = matchKeywords(
    idealCustomer,
    evidence,
  );

  const preview = research.preview ?? "";

  const scoreBreakdown: QualificationBreakdownItem[] = [
    {
      id: "industry",
      category: "ICP fit",
      label: "Industry relevance",
      points: industryScore,
      maxPoints: 20,
      status: industryScore > 0 ? "detected" : "unverified",
      explanation:
        matchedIndustry.length > 0
          ? `Matched industry terms: ${matchedIndustry.join(", ")}.`
          : "Target industry could not be confirmed.",
      evidence: extractEvidence(preview, matchedIndustry),
    },
    {
      id: "location",
      category: "ICP fit",
      label: "Location match",
      points: locationScore,
      maxPoints: 10,
      status: locationScore > 0 ? "detected" : "unverified",
      explanation: locationFound
        ? `The requested location "${location}" was found.`
        : `The requested location "${location}" was not confirmed.`,
      evidence: extractEvidence(preview, [location]),
    },
    {
      id: "ideal-customer",
      category: "ICP fit",
      label: "Ideal customer match",
      points: idealCustomerScore,
      maxPoints: 10,
      status:
        idealCustomerScore === 10
          ? "detected"
          : idealCustomerScore > 0
            ? "partial"
            : "unverified",
      explanation:
        matchedIdealTerms.length > 0
          ? `Matching terms: ${matchedIdealTerms.join(", ")}.`
          : "No sufficient matching customer-profile terms were found.",
      evidence: extractEvidence(preview, matchedIdealTerms),
    },
    {
      id: "contact",
      category: "Digital opportunity",
      label: "Contact accessibility",
      points: contactOpportunityScore,
      maxPoints: 10,
      status:
        !phoneSignal || !emailSignal
          ? "unverified"
          : contactOpportunityScore > 0
            ? "gap"
            : "detected",
      explanation:
        !phoneSignal || !emailSignal
          ? "Contact signals were not fully available."
          : contactOpportunityScore > 0
            ? "One or more contact methods were not detected."
            : "Both phone and email signals were detected.",
      evidence:
        phoneSignal?.evidence || emailSignal?.evidence || null,
    },
    {
      id: "booking",
      category: "Digital opportunity",
      label: "Online booking",
      points: bookingOpportunityScore,
      maxPoints: 8,
      status:
        !bookingRelevant
          ? "not-applicable"
          : !bookingSignal
            ? "unverified"
            : bookingOpportunityScore > 0
              ? "gap"
              : "detected",
      explanation:
        !bookingRelevant
          ? "Booking is not included in this business-type scoring rule."
          : !bookingSignal
            ? "Booking signal was unavailable."
            : bookingOpportunityScore > 0
              ? "No booking or reservation signal was detected."
              : "Booking or reservation signal was detected.",
      evidence: bookingSignal?.evidence ?? null,
    },
    {
      id: "offering",
      category: "Digital opportunity",
      label: "Menu / product offering",
      points: offeringOpportunityScore,
      maxPoints: 7,
      status: !offeringSignal
        ? "unverified"
        : offeringOpportunityScore > 0
          ? "gap"
          : "detected",
      explanation: !offeringSignal
        ? "Offering signal was unavailable."
        : offeringOpportunityScore > 0
          ? "No offering signal was detected."
          : "A menu, product, or service offering was detected.",
      evidence: offeringSignal?.evidence ?? null,
    },
    {
      id: "address",
      category: "Digital opportunity",
      label: "Address visibility",
      points: addressOpportunityScore,
      maxPoints: 5,
      status: !addressSignal
        ? "unverified"
        : addressOpportunityScore > 0
          ? "gap"
          : "detected",
      explanation: !addressSignal
        ? "Address signal was unavailable."
        : addressOpportunityScore > 0
          ? "No address signal was detected."
          : "A location or address signal was detected.",
      evidence: addressSignal?.evidence ?? null,
    },
    {
      id: "social",
      category: "Digital opportunity",
      label: "Social media presence",
      points: socialOpportunityScore,
      maxPoints: 4,
      status: !socialSignal
        ? "unverified"
        : socialOpportunityScore > 0
          ? "gap"
          : "detected",
      explanation: !socialSignal
        ? "Social media signal was unavailable."
        : socialOpportunityScore > 0
          ? "No social media links were detected."
          : "Social media links were detected.",
      evidence: socialSignal?.evidence ?? null,
    },
    {
      id: "cta",
      category: "Digital opportunity",
      label: "Call to action",
      points: ctaOpportunityScore,
      maxPoints: 6,
      status: !ctaSignal
        ? "unverified"
        : ctaOpportunityScore > 0
          ? "gap"
          : "detected",
      explanation: !ctaSignal
        ? "Call-to-action signal was unavailable."
        : ctaOpportunityScore > 0
          ? "No clear call to action was detected."
          : "A call to action was detected.",
      evidence: ctaSignal?.evidence ?? null,
    },
    {
      id: "http",
      category: "Evidence confidence",
      label: "Website response",
      points: httpConfidencePoints,
      maxPoints: 10,
      status: httpConfidencePoints > 0 ? "detected" : "unverified",
      explanation: `HTTP status: ${research.pageStatus}.`,
      evidence: null,
    },
    {
      id: "content",
      category: "Evidence confidence",
      label: "Extracted content",
      points: contentConfidencePoints,
      maxPoints: 10,
      status:
        contentConfidencePoints === 10
          ? "detected"
          : contentConfidencePoints > 0
            ? "partial"
            : "unverified",
      explanation: `${research.contentLength.toLocaleString()} characters extracted from the page.`,
      evidence: null,
    },
  ];

  return {
    priorityScore,
    priority,
    fitScore,
    opportunityScore,
    confidenceScore,
    digitalMaturityScore,
    strengths,
    opportunities,
    reasons,
    limitations,
    scoreBreakdown,
  };
}
