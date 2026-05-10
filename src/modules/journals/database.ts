import type { JournalAiPolicyRecord, JournalArticleTypeRecord, JournalConfidenceLevel, JournalGuidelineSourceRecord, JournalMetadataRecord, JournalRequirementApplicability, JournalRequirementRecord, JournalVerificationLogRecord, PublisherRecord } from "@/modules/core/types";

const checkedDate = "2026-05-10";
const confirmationNotice = "Needs author confirmation before submission. Verify the current journal-specific guide and policy pages.";

type PublisherSeed = {
  id: string;
  name: string;
  websiteUrl: string;
  authorGuidelinesUrl: string;
  aiPolicyUrl: string;
  discipline: string;
  category: string;
  referenceStyleNote: string;
  confidenceLevel: JournalConfidenceLevel;
  notes: string;
};

const publisherSeeds: PublisherSeed[] = [
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e001",
    name: "Elsevier",
    websiteUrl: "https://www.elsevier.com",
    authorGuidelinesUrl: "https://www.elsevier.com/researcher/author/policies-and-guidelines",
    aiPolicyUrl: "https://www.elsevier.com/about/policies-and-standards/the-use-of-generative-ai-and-ai-assisted-technologies-in-writing-for-elsevier",
    discipline: "Multidisciplinary",
    category: "Publisher-level starter profile",
    referenceStyleNote: "Reference style varies by Elsevier journal. Confirm the selected journal guide before formatting.",
    confidenceLevel: "Medium",
    notes: "Publisher-level starter metadata only; individual Elsevier journals may differ."
  },
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e002",
    name: "Springer Nature",
    websiteUrl: "https://www.springernature.com",
    authorGuidelinesUrl: "https://www.springernature.com/gp/authors",
    aiPolicyUrl: "https://www.springernature.com/gp/editorial-policies/artificial-intelligence--ai-/25428500",
    discipline: "Multidisciplinary",
    category: "Publisher-level starter profile",
    referenceStyleNote: "Reference style varies by Springer Nature journal and article type.",
    confidenceLevel: "Medium",
    notes: "Publisher-level starter metadata only; verify the specific journal submission guidelines."
  },
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e003",
    name: "Wiley",
    websiteUrl: "https://www.wiley.com",
    authorGuidelinesUrl: "https://authorservices.wiley.com/author-resources/Journal-Authors/Prepare/index.html",
    aiPolicyUrl: "https://authorservices.wiley.com/ethics-guidelines/index.html",
    discipline: "Multidisciplinary",
    category: "Publisher-level starter profile",
    referenceStyleNote: "Reference style varies by Wiley journal. Check the author guidelines for the selected title.",
    confidenceLevel: "Medium",
    notes: "Publisher-level starter metadata only; journal pages remain authoritative."
  },
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e004",
    name: "Taylor & Francis",
    websiteUrl: "https://www.tandfonline.com",
    authorGuidelinesUrl: "https://authorservices.taylorandfrancis.com/publishing-your-research/writing-your-paper/",
    aiPolicyUrl: "https://authorservices.taylorandfrancis.com/editorial-policies/defining-authorship-research-paper/",
    discipline: "Multidisciplinary",
    category: "Publisher-level starter profile",
    referenceStyleNote: "Reference style varies by Taylor & Francis journal.",
    confidenceLevel: "Medium",
    notes: "Publisher-level starter metadata only; journal-specific instructions must be checked."
  },
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e005",
    name: "MDPI",
    websiteUrl: "https://www.mdpi.com",
    authorGuidelinesUrl: "https://www.mdpi.com/authors/instructions",
    aiPolicyUrl: "https://www.mdpi.com/ethics",
    discipline: "Multidisciplinary",
    category: "Publisher-level starter profile",
    referenceStyleNote: "MDPI reference guidance should be confirmed against the target journal instructions.",
    confidenceLevel: "Medium",
    notes: "Publisher-level starter metadata only; verify the selected MDPI journal page."
  },
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e006",
    name: "IEEE",
    websiteUrl: "https://www.ieee.org",
    authorGuidelinesUrl: "https://journals.ieeeauthorcenter.ieee.org/",
    aiPolicyUrl: "https://journals.ieeeauthorcenter.ieee.org/become-an-ieee-journal-author/publishing-ethics/guidelines-and-policies/",
    discipline: "Engineering, computer science, technology",
    category: "Publisher-level starter profile",
    referenceStyleNote: "IEEE journals usually use IEEE reference conventions, but journal-specific instructions remain authoritative.",
    confidenceLevel: "Medium",
    notes: "Publisher-level starter metadata only; verify publication-specific requirements."
  },
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e007",
    name: "ACM",
    websiteUrl: "https://www.acm.org",
    authorGuidelinesUrl: "https://www.acm.org/publications/authors/submissions",
    aiPolicyUrl: "https://www.acm.org/publications/policies/frequently-asked-questions",
    discipline: "Computer science",
    category: "Publisher-level starter profile",
    referenceStyleNote: "ACM publications use ACM templates and reference requirements; verify the venue instructions.",
    confidenceLevel: "Medium",
    notes: "Publisher-level starter metadata only; conference and journal requirements can differ."
  },
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e008",
    name: "Sage",
    websiteUrl: "https://sagepub.com",
    authorGuidelinesUrl: "https://us.sagepub.com/en-us/nam/journal-author-gateway",
    aiPolicyUrl: "https://us.sagepub.com/en-us/nam/publishing-policies",
    discipline: "Multidisciplinary",
    category: "Publisher-level starter profile",
    referenceStyleNote: "Sage reference style varies by journal.",
    confidenceLevel: "Medium",
    notes: "Publisher-level starter metadata only; journal author gateway pages should be checked."
  },
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e009",
    name: "Frontiers",
    websiteUrl: "https://www.frontiersin.org",
    authorGuidelinesUrl: "https://www.frontiersin.org/guidelines/author-guidelines",
    aiPolicyUrl: "https://www.frontiersin.org/guidelines/policies-and-publication-ethics",
    discipline: "Multidisciplinary",
    category: "Publisher-level starter profile",
    referenceStyleNote: "Frontiers article guidelines and reference requirements should be checked for the target journal.",
    confidenceLevel: "Medium",
    notes: "Publisher-level starter metadata only; verify the article type and specialty section."
  },
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e010",
    name: "PLOS",
    websiteUrl: "https://plos.org",
    authorGuidelinesUrl: "https://journals.plos.org/plosone/s/submission-guidelines",
    aiPolicyUrl: "https://journals.plos.org/plosone/s/ai-tools-and-technologies",
    discipline: "Multidisciplinary open science",
    category: "Publisher-level starter profile",
    referenceStyleNote: "PLOS journal requirements vary by title; confirm the target journal submission guidelines.",
    confidenceLevel: "Medium",
    notes: "PLOS ONE URLs are used as starter examples; verify the selected PLOS journal."
  },
  {
    id: "0f9a57af-6d65-4f71-a6c5-ef5d58a4e011",
    name: "Nature Portfolio",
    websiteUrl: "https://www.nature.com",
    authorGuidelinesUrl: "https://www.nature.com/nature-portfolio/for-authors",
    aiPolicyUrl: "https://www.nature.com/nature-portfolio/editorial-policies/ai",
    discipline: "Multidisciplinary research",
    category: "Publisher-level starter profile",
    referenceStyleNote: "Nature Portfolio reference and reporting requirements vary by journal and article type.",
    confidenceLevel: "Medium",
    notes: "Publisher-level starter metadata only; individual Nature Portfolio journals remain authoritative."
  }
];

export const publisherRecords: PublisherRecord[] = publisherSeeds.map((seed) => ({
  id: seed.id,
  name: seed.name,
  websiteUrl: seed.websiteUrl,
  notes: seed.notes,
  verificationStatus: "Needs Author Confirmation",
  confidenceLevel: seed.confidenceLevel,
  lastVerifiedDate: checkedDate
}));

export const journalDatabaseRecords: JournalMetadataRecord[] = publisherSeeds.map((seed, index) => {
  const journalId = `1f9a57af-6d65-4f71-a6c5-ef5d58a4e0${String(index + 1).padStart(2, "0")}`;
  return {
    id: journalId,
    name: `${seed.name} publisher-level journal requirements`,
    publisherId: seed.id,
    publisherName: seed.name,
    discipline: seed.discipline,
    category: seed.category,
    authorGuidelinesUrl: seed.authorGuidelinesUrl,
    aiPolicyUrl: seed.aiPolicyUrl,
    articleTypes: articleTypes(journalId, seed.authorGuidelinesUrl),
    requirements: requirements(journalId, seed.authorGuidelinesUrl, seed.aiPolicyUrl, seed.confidenceLevel),
    aiPolicy: aiPolicy(journalId, seed.aiPolicyUrl, seed.confidenceLevel),
    guidelineSources: guidelineSources(journalId, seed),
    verificationLogs: verificationLogs(journalId, seed.authorGuidelinesUrl),
    referenceStyleNote: seed.referenceStyleNote,
    lastVerifiedDate: checkedDate,
    verificationStatus: "Needs Author Confirmation",
    confidenceLevel: seed.confidenceLevel,
    needsAuthorConfirmation: true
  };
});

export type JournalMetadataLookupInput = {
  query: string;
  issn?: string;
  doi?: string;
};

export type JournalMetadataLookupResult = {
  provider: "Crossref" | "OpenAlex" | "DOAJ";
  status: "not_configured";
  message: string;
  records: JournalMetadataRecord[];
};

export interface JournalMetadataProvider {
  providerName: "Crossref" | "OpenAlex" | "DOAJ";
  lookup(input: JournalMetadataLookupInput): Promise<JournalMetadataLookupResult>;
}

export class CrossrefJournalMetadataProvider implements JournalMetadataProvider {
  providerName = "Crossref" as const;
  async lookup(input: JournalMetadataLookupInput): Promise<JournalMetadataLookupResult> {
    void input;
    return notConfiguredLookup("Crossref");
  }
}

export class OpenAlexJournalMetadataProvider implements JournalMetadataProvider {
  providerName = "OpenAlex" as const;
  async lookup(input: JournalMetadataLookupInput): Promise<JournalMetadataLookupResult> {
    void input;
    return notConfiguredLookup("OpenAlex");
  }
}

export class DoajJournalMetadataProvider implements JournalMetadataProvider {
  providerName = "DOAJ" as const;
  async lookup(input: JournalMetadataLookupInput): Promise<JournalMetadataLookupResult> {
    void input;
    return notConfiguredLookup("DOAJ");
  }
}

export function searchJournalRecords(query: string, records: JournalMetadataRecord[] = journalDatabaseRecords) {
  const normalized = normalize(query);
  if (!normalized) return records;
  return records.filter((record) => {
    const haystack = normalize([
      record.name,
      record.publisherName,
      record.discipline,
      record.category,
      record.issn ?? "",
      record.eissn ?? ""
    ].join(" "));
    return haystack.includes(normalized);
  });
}

export function getJournalRecord(recordId?: string) {
  if (!recordId) return undefined;
  return journalDatabaseRecords.find((record) => record.id === recordId);
}

export function journalRecordToProfile(record: JournalMetadataRecord) {
  const requirement = (key: string) => record.requirements.find((item) => item.requirementKey === key);
  const isRequired = (key: string) => requirement(key)?.applicability === "Required";
  const isRecommendedOrRequired = (key: string) => {
    const applicability = requirement(key)?.applicability;
    return applicability === "Required" || applicability === "Recommended" || applicability === "Varies by Journal";
  };

  return {
    id: `journal-db-${record.id}`,
    name: record.name,
    publisherStyle: record.publisherName,
    recommendedStructure: ["Title", "Abstract", "Introduction", "Methods", "Results", "Discussion", "Conclusion", "References"],
    abstractRequirements: `${requirement("abstract")?.details ?? "Abstract requirements vary by journal."} ${confirmationNotice}`,
    highlightsRequired: isRequired("highlights"),
    graphicalAbstractRequired: isRequired("graphical-abstract"),
    competingInterestsRequired: isRecommendedOrRequired("competing-interests"),
    fundingStatementRequired: isRecommendedOrRequired("funding"),
    dataAvailabilityRequired: isRecommendedOrRequired("data-availability"),
    aiUseDisclosureRequired: record.aiPolicy.disclosureRequired !== "Not Required" && record.aiPolicy.disclosureRequired !== "Unknown",
    referenceStyleNotes: `${record.referenceStyleNote} ${confirmationNotice}`,
    figureTableRules: `${requirement("figure-table-captions")?.details ?? "Figure and table rules vary by journal."} ${confirmationNotice}`,
    ethicsStatementRequired: isRecommendedOrRequired("ethics"),
    supplementaryMaterialNotes: `${requirement("supplementary-material")?.details ?? "Supplementary material rules vary by journal."} ${confirmationNotice}`
  };
}

function articleTypes(journalId: string, sourceUrl: string): JournalArticleTypeRecord[] {
  return ["Research article", "Review article", "Short communication / brief report"].map((name, index) => ({
    id: `${journalId}-article-type-${index + 1}`,
    journalId,
    name,
    notes: "Common publisher-level article type family. Verify availability and naming in the selected journal guide.",
    sourceUrl,
    lastCheckedDate: checkedDate,
    verificationStatus: "Needs Author Confirmation"
  }));
}

function requirements(journalId: string, authorGuidelinesUrl: string, aiPolicyUrl: string, confidenceLevel: JournalConfidenceLevel): JournalRequirementRecord[] {
  return [
    requirement(journalId, "abstract", "Abstract requirements", "Varies by Journal", "Abstract structure, headings, and word limits vary by journal and article type.", authorGuidelinesUrl, confidenceLevel),
    requirement(journalId, "highlights", "Highlights", "Varies by Journal", "Highlights may be required, optional, or unavailable depending on the journal.", authorGuidelinesUrl, confidenceLevel),
    requirement(journalId, "graphical-abstract", "Graphical abstract", "Varies by Journal", "Graphical abstract requirements vary by journal and article type.", authorGuidelinesUrl, confidenceLevel),
    requirement(journalId, "competing-interests", "Declaration of competing interests", "Recommended", "Competing-interest or conflict-of-interest declarations are commonly handled by publisher or journal policy.", authorGuidelinesUrl, confidenceLevel),
    requirement(journalId, "funding", "Funding statement", "Recommended", "Funding statements commonly need author verification, funder names, and grant details when applicable.", authorGuidelinesUrl, confidenceLevel),
    requirement(journalId, "data-availability", "Data availability statement", "Recommended", "Data availability expectations vary by journal, discipline, and article type.", authorGuidelinesUrl, confidenceLevel),
    requirement(journalId, "ai-use-disclosure", "AI-use disclosure statement", "Recommended", "AI-use disclosure must follow the publisher and selected journal's current AI policy.", aiPolicyUrl, confidenceLevel),
    requirement(journalId, "references", "References section", "Required", "Reference formatting and metadata requirements vary by journal.", authorGuidelinesUrl, confidenceLevel),
    requirement(journalId, "figure-table-captions", "Figure and table captions", "Recommended", "Artwork, caption, permission, and file-format requirements vary by journal.", authorGuidelinesUrl, confidenceLevel),
    requirement(journalId, "ethics", "Ethics statement", "Varies by Journal", "Ethics approval, consent, and reporting requirements depend on field, study design, and journal policy.", authorGuidelinesUrl, confidenceLevel),
    requirement(journalId, "supplementary-material", "Supplementary material", "Varies by Journal", "Supplementary material rules and file requirements vary by journal.", authorGuidelinesUrl, confidenceLevel)
  ];
}

function requirement(journalId: string, key: string, name: string, applicability: JournalRequirementApplicability, details: string, sourceUrl: string, confidenceLevel: JournalConfidenceLevel): JournalRequirementRecord {
  return {
    id: `${journalId}-${key}`,
    journalId,
    requirementKey: key,
    requirementName: name,
    applicability,
    details,
    sourceUrl,
    lastCheckedDate: checkedDate,
    verificationStatus: "Needs Author Confirmation",
    confidenceLevel
  };
}

function aiPolicy(journalId: string, policyUrl: string, confidenceLevel: JournalConfidenceLevel): JournalAiPolicyRecord {
  return {
    id: `${journalId}-ai-policy`,
    journalId,
    policyUrl,
    policySummary: `Publisher-level AI policy source captured for author review. ${confirmationNotice}`,
    disclosureRequired: "Recommended",
    lastCheckedDate: checkedDate,
    verificationStatus: "Needs Author Confirmation",
    confidenceLevel
  };
}

function guidelineSources(journalId: string, seed: PublisherSeed): JournalGuidelineSourceRecord[] {
  return [
    {
      id: `${journalId}-author-guidelines`,
      journalId,
      sourceType: "Author Guidelines",
      title: `${seed.name} author guidelines`,
      url: seed.authorGuidelinesUrl,
      lastCheckedDate: checkedDate,
      verificationStatus: "Needs Author Confirmation",
      notes: confirmationNotice
    },
    {
      id: `${journalId}-ai-guidelines`,
      journalId,
      sourceType: "AI Policy",
      title: `${seed.name} AI policy`,
      url: seed.aiPolicyUrl,
      lastCheckedDate: checkedDate,
      verificationStatus: "Needs Author Confirmation",
      notes: confirmationNotice
    }
  ];
}

function verificationLogs(journalId: string, sourceUrl: string): JournalVerificationLogRecord[] {
  return [
    {
      id: `${journalId}-verification-log`,
      journalId,
      checkedAt: checkedDate,
      checkedBy: "ScholaSeal starter seed",
      status: "Needs Author Confirmation",
      sourceUrl,
      notes: "Starter publisher-level metadata loaded. Author must verify journal-specific rules before submission."
    }
  ];
}

function notConfiguredLookup(provider: JournalMetadataLookupResult["provider"]): JournalMetadataLookupResult {
  return {
    provider,
    status: "not_configured",
    message: `${provider} journal metadata lookup is not configured in the MVP. Requires API/network integration and author verification before use.`,
    records: []
  };
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
