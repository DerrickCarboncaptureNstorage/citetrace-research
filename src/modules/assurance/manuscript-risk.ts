import type { ChecklistItem, EvidenceItem, ManuscriptSection } from "@/modules/core/types";

export type ManuscriptRiskFactor = {
  id: string;
  label: string;
  count: number;
  penalty: number;
  explanation: string;
  recommendedAction: string;
};

export type ManuscriptRiskScore = {
  score: number;
  level: "Low" | "Medium" | "High" | "Critical";
  factors: ManuscriptRiskFactor[];
  explanation: string;
};

export function calculateManuscriptRiskScore(input: {
  evidenceItems: EvidenceItem[];
  sections: ManuscriptSection[];
  checklistItems: ChecklistItem[];
}): ManuscriptRiskScore {
  const unsupportedClaims = input.evidenceItems.filter((item) => item.claim.trim() && item.evidenceStrength === "Unsupported").length;
  const weakEvidence = input.evidenceItems.filter((item) => item.claim.trim() && item.evidenceStrength === "Weak").length;
  const missingDoiUrl = input.evidenceItems.filter((item) => item.claim.trim() && !item.doiOrUrl.trim()).length;
  const emptyRequiredSections = requiredSectionNames.filter((name) => !input.sections.find((section) => section.name === name)?.draftText.trim()).length;
  const unapprovedSections = input.sections.filter((section) => section.authorReviewStatus !== "Approved").length;
  const missingChecklistItems = input.checklistItems.filter((item) => item.status === "Missing").length;

  const missingStatement = (name: string) => input.sections.find((section) => section.name === name)?.draftText.trim() ? 0 : 1;

  const factors: ManuscriptRiskFactor[] = [
    factor("unsupported-claims", "Unsupported claims", unsupportedClaims, 18, "Claims marked Unsupported should not be used until evidence is added.", "Remove unsupported claims or link them to verified evidence."),
    factor("weak-evidence", "Weak evidence", weakEvidence, 9, "Weak evidence may require stronger sources or qualified wording.", "Add stronger evidence or soften claim language."),
    factor("missing-doi-url", "Missing DOI/URL", missingDoiUrl, 7, "Claims without a DOI, URL, dataset link, or repository reference are harder to verify.", "Add a verified DOI, URL, dataset link, or repository locator."),
    factor("empty-required-sections", "Empty required manuscript sections", emptyRequiredSections, 10, "Core manuscript sections or declarations are empty.", "Complete missing sections with author-reviewed text."),
    factor("missing-ai-disclosure", "Missing AI-use disclosure", missingStatement("AI-use disclosure"), 12, "AI-use disclosure is missing from manuscript sections.", "Add a truthful AI-use disclosure and verify target journal policy."),
    factor("missing-data-availability", "Missing data availability statement", missingStatement("Data availability statement"), 10, "Data availability statement is missing.", "Add a data availability statement appropriate to the project."),
    factor("missing-competing-interests", "Missing declaration of competing interests", missingStatement("Declaration of competing interests"), 8, "Competing interests declaration is missing.", "Add a declaration of competing interests, even when there are none to declare."),
    factor("missing-funding", "Missing funding statement", missingStatement("Funding statement"), 7, "Funding statement is missing.", "Add a funding statement or state that no specific funding was received where accurate."),
    factor("unapproved-sections", "Unapproved manuscript sections", unapprovedSections, 2, "Sections not approved by the author remain review risks.", "Review each section and mark it Approved only after verification."),
    factor("missing-checklist-items", "Missing journal checklist items", missingChecklistItems, 6, "Journal checklist items are still marked Missing.", "Resolve missing journal checklist items after checking current author guidelines.")
  ].filter((item) => item.count > 0);

  const penalty = factors.reduce((total, item) => total + item.count * item.penalty, 0);
  const score = Math.max(0, Math.min(100, 100 - penalty));

  return {
    score,
    level: score < 35 ? "Critical" : score < 60 ? "High" : score < 80 ? "Medium" : "Low",
    factors,
    explanation: `Deterministic MVP manuscript risk score ${score}/100. Lower scores indicate more unresolved evidence, compliance, disclosure, and author-review risks. This is not a publication or peer-review prediction.`
  };
}

function factor(id: string, label: string, count: number, penalty: number, explanation: string, recommendedAction: string): ManuscriptRiskFactor {
  return { id, label, count, penalty, explanation, recommendedAction };
}

const requiredSectionNames = [
  "Title",
  "Abstract",
  "Introduction",
  "Methods",
  "Results",
  "Discussion",
  "Conclusion",
  "References"
] as const;
