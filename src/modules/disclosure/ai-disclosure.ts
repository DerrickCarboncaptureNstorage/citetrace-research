import type { AiDisclosureAnswers, AiDisclosureStatus, AiUseDisclosureRecord } from "@/modules/core/types";

export const aiDisclosureQuestionLabels: Record<keyof AiDisclosureAnswers, string> = {
  literatureSearch: "literature search",
  sourceSummarisation: "source summarisation",
  evidenceExtraction: "evidence extraction",
  manuscriptDrafting: "manuscript drafting",
  languageEditing: "language editing",
  dataAnalysis: "data analysis",
  figuresTables: "figures/tables",
  humanReviewCompleted: "human review completed",
  outputsVerifiedByAuthor: "AI-generated outputs verified by the author"
};

export const defaultAiDisclosureAnswers: AiDisclosureAnswers = {
  literatureSearch: false,
  sourceSummarisation: false,
  evidenceExtraction: false,
  manuscriptDrafting: false,
  languageEditing: false,
  dataAnalysis: false,
  figuresTables: false,
  humanReviewCompleted: false,
  outputsVerifiedByAuthor: false
};

const aiUseKeys: Array<keyof AiDisclosureAnswers> = [
  "literatureSearch",
  "sourceSummarisation",
  "evidenceExtraction",
  "manuscriptDrafting",
  "languageEditing",
  "dataAnalysis",
  "figuresTables"
];

export function getAiUseLabels(answers: AiDisclosureAnswers) {
  return aiUseKeys.filter((key) => answers[key]).map((key) => aiDisclosureQuestionLabels[key]);
}

export function generateAiUseDisclosureStatement(answers: AiDisclosureAnswers) {
  const uses = getAiUseLabels(answers);
  const warnings = getAiDisclosureWarnings(answers);
  const aiUseSentence = uses.length > 0
    ? `The authors report that AI tools were used for ${formatList(uses)}.`
    : "The authors report that AI tools were not used for literature search, source summarisation, evidence extraction, manuscript drafting, language editing, data analysis, or figures/tables.";
  const reviewSentence = answers.humanReviewCompleted
    ? "Human review of the AI-assisted workflow was reported as completed."
    : "Human review of the AI-assisted workflow has not yet been reported as completed.";
  const verificationSentence = answers.outputsVerifiedByAuthor
    ? "All AI-generated outputs were reported as verified by the author before manuscript use."
    : "AI-generated outputs have not yet been reported as fully verified by the author.";

  return {
    statement: [
      aiUseSentence,
      reviewSentence,
      verificationSentence,
      "This draft disclosure is based only on the completed ScholaSeal questionnaire and must be checked against the target journal's current AI policy before submission."
    ].join(" "),
    warnings
  };
}

export function deriveAiDisclosureStatus(answers: AiDisclosureAnswers, currentStatus: AiDisclosureStatus = "Drafted"): AiDisclosureStatus {
  if (currentStatus === "Approved") {
    return "Approved";
  }

  const usesAi = getAiUseLabels(answers).length > 0;
  if (usesAi && (!answers.humanReviewCompleted || !answers.outputsVerifiedByAuthor)) {
    return "Needs Review";
  }

  return "Drafted";
}

export function createAiUseDisclosureRecord(projectId: string, answers: AiDisclosureAnswers, status?: AiDisclosureStatus): AiUseDisclosureRecord {
  const now = new Date().toISOString();
  const generated = generateAiUseDisclosureStatement(answers);
  return {
    id: crypto.randomUUID(),
    projectId,
    status: status ?? deriveAiDisclosureStatus(answers),
    answers,
    draftStatement: generated.statement,
    warnings: generated.warnings,
    createdAt: now,
    updatedAt: now
  };
}

export function getAiDisclosureWarnings(answers: AiDisclosureAnswers) {
  const warnings = [
    "This disclosure must be reviewed by the author before submission.",
    "Check the target journal's current AI policy before submission.",
    "AI tools cannot replace author responsibility."
  ];

  if (getAiUseLabels(answers).length > 0 && !answers.humanReviewCompleted) {
    warnings.push("Human review is not marked complete.");
  }

  if (getAiUseLabels(answers).length > 0 && !answers.outputsVerifiedByAuthor) {
    warnings.push("AI-generated outputs are not marked as fully author verified.");
  }

  return warnings;
}

function formatList(values: string[]) {
  if (values.length === 0) return "";
  if (values.length === 1) return values[0];
  if (values.length === 2) return `${values[0]} and ${values[1]}`;
  return `${values.slice(0, -1).join(", ")}, and ${values[values.length - 1]}`;
}
