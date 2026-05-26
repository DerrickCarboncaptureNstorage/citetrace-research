import type { ChecklistItem, IssueSeverity } from "@/modules/core/types";
import { buildJournalChecklist } from "@/modules/journals/checklist";
import { journalProfiles } from "@/modules/journals/profiles";

export type FreeRiskCheckInput = {
  title: string;
  abstractText: string;
  manuscriptExcerpt?: string;
  researchCategory: string;
  targetJournalStyle: string;
};

export type FreeRiskCheckIssue = {
  id: string;
  severity: IssueSeverity;
  title: string;
  explanation: string;
  recommendedFix: string;
};

export type FreeRiskCheckResult = {
  score: number;
  level: "Low" | "Medium" | "High" | "Critical";
  issues: FreeRiskCheckIssue[];
  checklistGaps: ChecklistItem[];
  explanation: string;
};

const aimSignals = /\b(aim|objective|purpose|we seek|this study|this paper|investigate|evaluate|assess|examine|analy[sz]e)\b/i;
const methodSignals = /\b(method|methodology|data|dataset|sample|participants|experiment|analysis|model|survey|interview|protocol|case study|materials)\b/i;
const dataAvailabilitySignals = /\b(data availability|data are available|dataset available|repository|code availability|materials availability)\b/i;
const aiDisclosureSignals = /\b(ai-use disclosure|artificial intelligence|generative ai|large language model|chatgpt|language model|ai tool)\b/i;
const strongClaimSignals = /\b(proves?|confirms?|demonstrates?|significant|significantly|increase[sd]?|decrease[sd]?|improves?|reduces?|establishes?|guarantees?)\b/i;
const referenceSignals = /\b(references|bibliography|works cited)\b/i;
const citationSignals = /(\[[0-9,\-\s]+\]|\([A-Z][A-Za-z-]+(?: et al\.)?,\s?\d{4}\)|doi:|https?:\/\/)/i;

export function runFreeManuscriptRiskCheck(input: FreeRiskCheckInput): FreeRiskCheckResult {
  const text = [input.title, input.abstractText, input.manuscriptExcerpt ?? ""].join("\n\n").trim();
  const issues: FreeRiskCheckIssue[] = [];

  if (!aimSignals.test(input.abstractText) && !aimSignals.test(input.manuscriptExcerpt ?? "")) {
    issues.push(issue("missing-aim", "High", "Missing aim or objective signal", "The abstract or excerpt does not clearly signal the manuscript aim, objective, purpose, or research question.", "Add a concise author-written aim or objective statement."));
  }

  if (!methodSignals.test(text)) {
    issues.push(issue("missing-method", "High", "Missing method signal", "The pasted text does not include a clear method, data, sample, protocol, analysis, or materials signal.", "Add a methods/data description appropriate to the article type and discipline."));
  }

  if (!dataAvailabilitySignals.test(text)) {
    issues.push(issue("missing-data-availability", "Medium", "Missing data availability statement", "No data availability, code availability, repository, or materials availability signal was detected.", "Add a truthful data availability statement or explain why data sharing is not applicable."));
  }

  if (!aiDisclosureSignals.test(text)) {
    issues.push(issue("missing-ai-disclosure", "Medium", "Missing AI-use disclosure", "No AI-use disclosure signal was detected.", "Add a truthful AI-use disclosure when AI tools were used, and confirm the target journal policy."));
  }

  if (strongClaimSignals.test(text)) {
    issues.push(issue("unsupported-strong-claims", "High", "Strong claim language needs evidence support", "The pasted text contains strong language such as proves, confirms, significant, increase, decrease, improves, or reduces.", "Check each strong claim against verified evidence, data, and citation support before submission."));
  }

  const hasClaimLikeText = text.length > 240 || strongClaimSignals.test(text);
  const hasReferenceEvidence = referenceSignals.test(text) || citationSignals.test(text);
  if (hasClaimLikeText && !hasReferenceEvidence) {
    issues.push(issue("missing-references", "Medium", "References or citation signals not detected", "The excerpt appears to contain manuscript claims but no reference list, DOI, URL, or in-text citation signal was detected.", "Add verified references and link major claims to source evidence."));
  }

  const profile = journalProfiles.find((item) => item.id === input.targetJournalStyle || item.name === input.targetJournalStyle) ?? journalProfiles[2];
  const syntheticSections = [
    section("Title", input.title),
    section("Abstract", input.abstractText),
    section("References", referenceSignals.test(text) ? "Reference block detected in pasted text." : ""),
    section("AI-use disclosure", aiDisclosureSignals.test(text) ? "AI-use disclosure signal detected in pasted text." : ""),
    section("Data availability statement", dataAvailabilitySignals.test(text) ? "Data availability signal detected in pasted text." : ""),
    section("Declaration of competing interests", /\b(competing interests|conflict of interest|conflicts of interest)\b/i.test(text) ? "Declaration signal detected in pasted text." : ""),
    section("Funding statement", /\b(funding|grant|funder|financial support)\b/i.test(text) ? "Funding signal detected in pasted text." : "")
  ];
  const checklistGaps = buildJournalChecklist(profile, syntheticSections).filter((item) => item.status === "Missing");

  checklistGaps.forEach((item) => {
    issues.push(issue(
      `journal-${item.id}`,
      item.id === "ai-disclosure" || item.id === "data-availability" ? "High" : "Medium",
      `JournalFit gap: ${item.requirementName}`,
      item.notes,
      `${item.recommendedAction} Needs author confirmation against the current journal guide before submission.`
    ));
  });

  const penalty = issues.reduce((total, item) => total + severityPenalty(item.severity), 0);
  const score = Math.max(0, Math.min(100, 100 - penalty));

  return {
    score,
    level: score < 35 ? "Critical" : score < 60 ? "High" : score < 80 ? "Medium" : "Low",
    issues,
    checklistGaps,
    explanation: `Deterministic free manuscript risk score ${score}/100. This is not a peer-review prediction, journal decision, or publication guarantee.`
  };
}

function issue(id: string, severity: IssueSeverity, title: string, explanation: string, recommendedFix: string): FreeRiskCheckIssue {
  return { id, severity, title, explanation, recommendedFix };
}

function severityPenalty(severity: IssueSeverity) {
  return severity === "Critical" ? 24 : severity === "High" ? 14 : severity === "Medium" ? 8 : 3;
}

function section(name: string, draftText: string) {
  return {
    id: `risk-check-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name,
    draftText,
    linkedEvidenceCount: 0,
    unsupportedClaimCount: 0,
    authorReviewStatus: "Needs Review" as const,
    lastUpdated: new Date(0).toISOString()
  };
}
