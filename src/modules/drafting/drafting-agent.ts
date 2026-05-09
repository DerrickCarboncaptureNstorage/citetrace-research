import type {
  ClaimRiskScore,
  ContradictionReviewResult,
  DataValidationResult,
  DraftAgentOutput,
  DraftReadinessItem,
  DraftSection,
  EvidenceItem,
  ManuscriptProject,
  SourceDocument
} from "@/modules/core/types";

export type DraftingAgentInput = {
  project: ManuscriptProject;
  section: DraftSection;
  evidenceItems: EvidenceItem[];
  sourceDocuments: SourceDocument[];
  claimRiskScores: ClaimRiskScore[];
  dataValidationResult?: DataValidationResult;
  contradictionReview?: ContradictionReviewResult;
  authorNotes: string;
};

export type DraftingProvider = {
  name: string;
  isConfigured(): boolean;
  generate(input: DraftingAgentInput, usableEvidence: EvidenceItem[], warnings: string[], sourceReferences: string[]): Promise<{ text: string; message: string }>;
};

const noProviderMessage = "Drafting is not enabled because no LLM drafting provider is configured. Set OPENAI_API_KEY and OPENAI_DRAFTING_MODEL to enable provider-backed drafting.";

export const draftSections: DraftSection[] = [
  "Title suggestions",
  "Abstract draft",
  "Introduction draft",
  "Literature Review / Background draft",
  "Methods draft",
  "Results draft",
  "Discussion draft",
  "Conclusion draft",
  "Limitations draft"
];

export async function runDraftingAgent(input: DraftingAgentInput, provider: DraftingProvider = new OpenAiCompatibleDraftingProvider()): Promise<DraftAgentOutput> {
  const now = new Date().toISOString();
  const readiness = evaluateDraftReadiness(input);
  const blocked = readiness.some((item) => item.status === "Blocked");
  const usableEvidence = getUsableEvidence(input.evidenceItems);
  const warnings = buildWarnings(input, usableEvidence);
  const sourceReferences = buildSourceReferences(usableEvidence, input.sourceDocuments);

  if (blocked || usableEvidence.length === 0) {
    return output(input, now, "Refused", "", warnings, readiness, usableEvidence, sourceReferences, "Not configured", "Drafting refused because required approved evidence or section-specific prerequisites are missing.");
  }

  if (!provider.isConfigured()) {
    return output(
      input,
      now,
      "Refused",
      [
        "Draft text — author review required.",
        noProviderMessage,
        "Evidence readiness requirements:",
        ...readiness.map((item) => `- ${item.status}: ${item.label} — ${item.detail}`),
        "Approved evidence available for future provider-backed drafting:",
        ...usableEvidence.map((item) => `- Evidence ${item.id}: ${item.claim} [source: ${item.sourceTitle}; locator: ${item.doiOrUrl || "missing DOI/URL"}]`)
      ].join("\n"),
      warnings,
      readiness,
      usableEvidence,
      sourceReferences,
      "Not configured",
      noProviderMessage
    );
  }

  try {
    const generated = await provider.generate(input, usableEvidence, warnings, sourceReferences);
    const validatedText = ensureEvidenceMarkers(generated.text, usableEvidence);
    return output(input, now, "Needs Review", withDraftLabel(validatedText), warnings, readiness, usableEvidence, sourceReferences, "Configured", generated.message);
  } catch (error) {
    return output(input, now, "Refused", "", [...warnings, error instanceof Error ? error.message : "Drafting provider failed."], readiness, usableEvidence, sourceReferences, "Error", "Drafting provider failed before producing author-review text.");
  }
}

export function evaluateDraftReadiness(input: DraftingAgentInput): DraftReadinessItem[] {
  const evidenceWithClaims = input.evidenceItems.filter((item) => item.claim.trim());
  const approvedEvidence = input.evidenceItems.filter(isApprovedEvidence);
  const usableEvidence = getUsableEvidence(input.evidenceItems);
  const unsupportedEvidence = evidenceWithClaims.filter((item) => item.evidenceStrength === "Unsupported");
  const unverifiedEvidence = evidenceWithClaims.filter((item) => item.needsAuthorReview);
  const missingLocator = usableEvidence.filter((item) => !item.doiOrUrl.trim());
  const highClaimRisks = input.claimRiskScores.filter((item) => item.level === "High" || item.level === "Critical");
  const dataRisks = input.dataValidationResult?.items.filter((item) => item.validationStatus === "Unsupported" || item.validationStatus === "Contradiction Risk" || item.validationStatus === "Not Assessable") ?? [];
  const contradictionRisks = input.contradictionReview?.items.filter((item) => item.status === "Potential Contradiction" || item.status === "Weak Support" || item.status === "Needs Balance") ?? [];
  const methodSources = input.sourceDocuments.filter((item) => item.sourceType === "Dataset" || item.sourceType === "Notes" || item.notes.trim() || item.chunkCount > 0);
  const dataSources = input.sourceDocuments.filter((item) => item.sourceType === "Dataset");

  const checklist: DraftReadinessItem[] = [
    item("approved-evidence", "Approved evidence exists", approvedEvidence.length > 0 ? "Ready" : "Blocked", approvedEvidence.length > 0 ? `${approvedEvidence.length} approved evidence row(s) available.` : "No evidence rows are author-approved yet. Evidence must have a claim, excerpt, source title, authors, year, and author review cleared."),
    item("unsupported-excluded", "Unsupported evidence excluded", unsupportedEvidence.length > 0 ? "Warning" : "Ready", unsupportedEvidence.length > 0 ? `${unsupportedEvidence.length} unsupported evidence row(s) will not be used.` : "No unsupported evidence rows with claims were found."),
    item("author-verification", "Author verification complete", unverifiedEvidence.length > 0 ? "Warning" : "Ready", unverifiedEvidence.length > 0 ? `${unverifiedEvidence.length} evidence row(s) still need author review and will not be used.` : "Usable evidence rows are author reviewed."),
    item("source-locators", "Source locators present", missingLocator.length > 0 ? "Warning" : "Ready", missingLocator.length > 0 ? `${missingLocator.length} usable evidence row(s) are missing DOI/URL locators.` : "Usable evidence rows include source locators."),
    item("claim-risk", "Claim risk checked", highClaimRisks.length > 0 ? "Warning" : "Ready", highClaimRisks.length > 0 ? `${highClaimRisks.length} High/Critical Claim Risk Score(s) require caution.` : "No High/Critical Claim Risk Scores were provided for usable evidence."),
    item("data-validation", "Data validation checked", dataRisks.length > 0 ? "Warning" : "Ready", dataRisks.length > 0 ? `${dataRisks.length} data-validation risk item(s) require caution.` : "No unsupported, contradiction-risk, or not-assessable data validation items were found."),
    item("contradictions", "Contradiction risk checked", contradictionRisks.length > 0 ? "Warning" : "Ready", contradictionRisks.length > 0 ? `${contradictionRisks.length} contradiction-risk item(s) require caution.` : "No potential contradiction, weak support, or balance item was found.")
  ];

  if (input.section === "Methods draft") {
    checklist.push(item("methods-details", "Methods/source/data details exist", methodSources.length > 0 || input.authorNotes.trim().length > 30 ? "Ready" : "Blocked", methodSources.length > 0 || input.authorNotes.trim().length > 30 ? "Methods drafting has source notes, uploaded data/notes, chunks, or author notes to ground procedural detail." : "Methods drafting requires source notes, dataset/notes records, chunks, or substantive author notes."));
  }

  if (input.section === "Results draft") {
    checklist.push(item("results-data", "Results evidence or data exists", usableEvidence.length > 0 || dataSources.length > 0 ? "Ready" : "Blocked", usableEvidence.length > 0 || dataSources.length > 0 ? "Results drafting has evidence rows or dataset source metadata." : "Results drafting requires approved evidence or dataset source metadata."));
  }

  return checklist;
}

function isApprovedEvidence(item: EvidenceItem) {
  return Boolean(item.claim.trim() && item.evidenceExcerpt.trim() && item.sourceTitle.trim() && item.authors.trim() && item.year.trim() && !item.needsAuthorReview);
}

function getUsableEvidence(items: EvidenceItem[]) {
  return items.filter((item) => isApprovedEvidence(item) && item.evidenceStrength !== "Unsupported");
}

function buildWarnings(input: DraftingAgentInput, usableEvidence: EvidenceItem[]) {
  const usableIds = new Set(usableEvidence.map((item) => item.id));
  const warnings: string[] = [];
  const weak = usableEvidence.filter((item) => item.evidenceStrength === "Weak");
  const missingLocator = usableEvidence.filter((item) => !item.doiOrUrl.trim());
  const unsupported = input.evidenceItems.filter((item) => item.claim.trim() && item.evidenceStrength === "Unsupported");
  const unverified = input.evidenceItems.filter((item) => item.claim.trim() && item.needsAuthorReview);
  const riskyClaims = input.claimRiskScores.filter((item) => usableIds.has(item.evidenceItemId) && (item.level === "High" || item.level === "Critical"));
  const dataRisks = input.dataValidationResult?.items.filter((item) => item.evidenceItemId && usableIds.has(item.evidenceItemId) && (item.validationStatus === "Unsupported" || item.validationStatus === "Contradiction Risk" || item.validationStatus === "Not Assessable")) ?? [];
  const contradictionRisks = input.contradictionReview?.items.filter((item) => item.evidenceItemId && usableIds.has(item.evidenceItemId) && (item.status === "Potential Contradiction" || item.status === "Weak Support" || item.status === "Needs Balance")) ?? [];

  if (weak.length > 0) warnings.push(`${weak.length} usable evidence row(s) are marked Weak and require cautious wording.`);
  if (missingLocator.length > 0) warnings.push(`${missingLocator.length} usable evidence row(s) are missing DOI/URL locators.`);
  if (unsupported.length > 0) warnings.push(`${unsupported.length} unsupported evidence row(s) were excluded from drafting.`);
  if (unverified.length > 0) warnings.push(`${unverified.length} unverified evidence row(s) were excluded from drafting.`);
  if (riskyClaims.length > 0) warnings.push(`${riskyClaims.length} usable evidence row(s) have High/Critical Claim Risk Scores and must be treated cautiously.`);
  if (dataRisks.length > 0) warnings.push(`${dataRisks.length} usable evidence row(s) have data-validation risks.`);
  if (contradictionRisks.length > 0) warnings.push(`${contradictionRisks.length} usable evidence row(s) have contradiction-risk findings.`);
  return warnings;
}

function buildSourceReferences(evidence: EvidenceItem[], sources: SourceDocument[]) {
  return evidence.map((item) => {
    const source = sources.find((candidate) => normalize(candidate.title) === normalize(item.sourceTitle) || (item.doiOrUrl && (candidate.doi === item.doiOrUrl || candidate.url === item.doiOrUrl)));
    return `${item.id}: ${item.sourceTitle}; ${item.authors}; ${item.year}; ${item.doiOrUrl || source?.doi || source?.url || "locator missing"}`;
  });
}

function output(
  input: DraftingAgentInput,
  now: string,
  status: DraftAgentOutput["status"],
  draftText: string,
  warnings: string[],
  readinessChecklist: DraftReadinessItem[],
  evidence: EvidenceItem[],
  sourceReferences: string[],
  providerStatus: DraftAgentOutput["providerStatus"],
  providerMessage: string
): DraftAgentOutput {
  return {
    id: crypto.randomUUID(),
    projectId: input.project.id,
    userId: input.project.userId,
    section: input.section,
    status,
    label: "Draft text — author review required.",
    draftText,
    warnings,
    readinessChecklist,
    evidenceIds: evidence.map((item) => item.id),
    sourceReferences,
    providerStatus,
    providerMessage,
    createdAt: now,
    updatedAt: now
  };
}

function withDraftLabel(text: string) {
  const trimmed = text.trim();
  return trimmed.startsWith("Draft text — author review required.")
    ? trimmed
    : `Draft text — author review required.\n\n${trimmed}`;
}

function ensureEvidenceMarkers(text: string, evidence: EvidenceItem[]) {
  const hasEvidenceId = evidence.some((item) => text.includes(item.id));
  if (hasEvidenceId) return text;
  return `${text.trim()}\n\nEvidence used: ${evidence.map((item) => item.id).join(", ")}.`;
}

function item(id: string, label: string, status: DraftReadinessItem["status"], detail: string): DraftReadinessItem {
  return { id, label, status, detail };
}

function normalize(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

export class OpenAiCompatibleDraftingProvider implements DraftingProvider {
  name = "OpenAI-compatible drafting provider";

  isConfigured() {
    return Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_DRAFTING_MODEL);
  }

  async generate(input: DraftingAgentInput, usableEvidence: EvidenceItem[], warnings: string[], sourceReferences: string[]) {
    if (!this.isConfigured()) {
      throw new Error(noProviderMessage);
    }

    const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.OPENAI_DRAFTING_MODEL,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content: "You draft cautious manuscript text only from provided approved evidence. Do not invent citations, sources, data, journal rules, or research content. Every substantive sentence must include an evidence ID or source reference from the prompt. Mark output exactly with: Draft text — author review required."
          },
          {
            role: "user",
            content: JSON.stringify({
              requestedSection: input.section,
              project: {
                title: input.project.title,
                researchField: input.project.researchField,
                articleType: input.project.articleType,
                targetJournal: input.project.targetJournal,
                objective: input.project.abstractOrIdea,
                keywords: input.project.keywords
              },
              authorNotes: input.authorNotes,
              warnings,
              evidence: usableEvidence.map((item) => ({
                id: item.id,
                claim: item.claim,
                sourceTitle: item.sourceTitle,
                authors: item.authors,
                year: item.year,
                doiOrUrl: item.doiOrUrl,
                excerpt: item.evidenceExcerpt,
                strength: item.evidenceStrength,
                claimType: item.claimType
              })),
              sourceReferences
            })
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Drafting provider request failed with status ${response.status}.`);
    }

    const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error("Drafting provider returned no draft text.");
    }

    return { text, message: "Provider-backed draft generated from approved evidence. Author review is required." };
  }
}
