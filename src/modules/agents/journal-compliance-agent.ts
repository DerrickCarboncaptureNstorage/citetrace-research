import type { AgentResult, AiUseDisclosureRecord, ComplianceStatus, IssueSeverity, JournalComplianceIssue, JournalComplianceReview, JournalMetadataRecord, JournalProfile, JournalVerificationStatus, ManuscriptSection } from "@/modules/core/types";
import { journalRecordToProfile } from "@/modules/journals/database";

export type JournalComplianceAgentInput = {
  projectId: string;
  profile: JournalProfile;
  journalRecord?: JournalMetadataRecord;
  sections: ManuscriptSection[];
  aiDisclosure?: AiUseDisclosureRecord;
};

type Rule = {
  key: string;
  name: string;
  required: boolean;
  severity: IssueSeverity;
  explanation: string;
  recommendedAction: string;
  sectionNames?: string[];
  notApplicableExplanation?: string;
  sourceUrl?: string;
  lastCheckedDate?: string;
  verificationStatus?: JournalVerificationStatus;
};

export function runJournalComplianceAgent(input: JournalComplianceAgentInput): AgentResult<JournalComplianceReview> {
  const now = new Date().toISOString();
  const reviewId = crypto.randomUUID();
  const effectiveProfile = input.journalRecord ? journalRecordToProfile(input.journalRecord) : input.profile;
  const effectiveInput = { ...input, profile: effectiveProfile };
  const issues = buildComplianceRules(effectiveProfile, input.journalRecord).map((rule) => evaluateRule(rule, effectiveInput, reviewId, now));
  const actionableIssues = issues.filter((issue) => issue.status === "Missing" || issue.status === "Needs Review");
  const missingHigh = actionableIssues.some((issue) => issue.status === "Missing" && issue.severity === "High");
  const status: ComplianceStatus = missingHigh ? "Missing" : actionableIssues.length > 0 ? "Needs Review" : "Complete";
  const profileName = input.journalRecord?.name ?? effectiveProfile.name;

  return {
    agentName: "JournalComplianceAgent",
    status: "completed",
    message: `Journal compliance review completed against ${profileName}. ${actionableIssues.length} items require author review.`,
    data: {
      id: reviewId,
      projectId: input.projectId,
      journalProfileId: effectiveProfile.id,
      journalProfileName: profileName,
      status,
      summary: summarizeCompliance(status, actionableIssues.length, profileName, Boolean(input.journalRecord)),
      issueCount: actionableIssues.length,
      createdAt: now,
      updatedAt: now,
      issues
    }
  };
}

export function evaluateJournalCompliance(input: JournalComplianceAgentInput) {
  return runJournalComplianceAgent(input).data;
}

function buildComplianceRules(profile: JournalProfile, journalRecord?: JournalMetadataRecord): Rule[] {
  const metadata = (key: string) => journalRecord?.requirements.find((requirement) => requirement.requirementKey === key);
  const sourced = (key: string): Pick<Rule, "sourceUrl" | "lastCheckedDate" | "verificationStatus"> => {
    const requirement = metadata(key);
    return {
      sourceUrl: requirement?.sourceUrl ?? journalRecord?.authorGuidelinesUrl,
      lastCheckedDate: requirement?.lastCheckedDate ?? journalRecord?.lastVerifiedDate,
      verificationStatus: requirement?.verificationStatus ?? journalRecord?.verificationStatus
    };
  };
  const sourceSuffix = journalRecord
    ? " Source URL, last checked date, and verification status are shown for author confirmation before submission."
    : "";

  return [
    ...profile.recommendedStructure.map((sectionName): Rule => ({
      key: `section-${slug(sectionName)}`,
      name: `Required section: ${sectionName}`,
      required: true,
      severity: sectionName === "Title" || sectionName === "Abstract" || sectionName === "References" ? "High" : "Medium",
      explanation: `${profile.name} recommends a ${sectionName} section.${sourceSuffix}`,
      recommendedAction: `Add or verify the ${sectionName} section using the current journal instructions.`,
      sectionNames: sectionAliases(sectionName),
      ...sourced("abstract")
    })),
    {
      key: "abstract-structure",
      name: "Abstract presence and structure",
      required: true,
      severity: "High",
      explanation: `${profile.abstractRequirements}${sourceSuffix}`,
      recommendedAction: "Draft the abstract and verify word count, headings, and abbreviation rules against the current journal guide.",
      sectionNames: ["Abstract"],
      ...sourced("abstract")
    },
    {
      key: "highlights",
      name: "Highlights requirement",
      required: profile.highlightsRequired,
      severity: profile.highlightsRequired ? "Medium" : "Low",
      explanation: metadata("highlights")?.details ?? (profile.highlightsRequired ? "This profile requires highlights." : "Highlights are not required by this profile."),
      recommendedAction: profile.highlightsRequired ? "Add author-approved highlights based only on verified evidence." : "Confirm the current journal guide before submission.",
      sectionNames: ["Highlights"],
      notApplicableExplanation: "Highlights are not required by this profile.",
      ...sourced("highlights")
    },
    {
      key: "graphical-abstract",
      name: "Graphical abstract requirement",
      required: profile.graphicalAbstractRequired,
      severity: profile.graphicalAbstractRequired ? "Medium" : "Low",
      explanation: metadata("graphical-abstract")?.details ?? (profile.graphicalAbstractRequired ? "This profile requires a graphical abstract." : "Graphical abstract is optional or not required in this profile."),
      recommendedAction: "Confirm journal-specific graphical abstract and artwork requirements.",
      sectionNames: ["Graphical abstract"],
      notApplicableExplanation: "Graphical abstract is not required by this profile.",
      ...sourced("graphical-abstract")
    },
    statementRule("competing-interests", "Declaration of competing interests", profile.competingInterestsRequired, "Declaration of competing interests", "Add a complete declaration or a no-conflicts statement if accurate.", sourced("competing-interests"), metadata("competing-interests")?.details),
    statementRule("funding", "Funding statement", profile.fundingStatementRequired, "Funding statement", "Add funder names, grant numbers, and author verification.", sourced("funding"), metadata("funding")?.details),
    statementRule("data-availability", "Data availability statement", profile.dataAvailabilityRequired, "Data availability statement", "State where data can be accessed or why it cannot be shared.", sourced("data-availability"), metadata("data-availability")?.details),
    statementRule("ai-use-disclosure", "AI-use disclosure statement", profile.aiUseDisclosureRequired, "AI-use disclosure", "Describe AI assistance honestly and verify the current journal AI-use disclosure policy.", sourced("ai-use-disclosure"), journalRecord?.aiPolicy.policySummary ?? metadata("ai-use-disclosure")?.details),
    {
      key: "references",
      name: "References section",
      required: true,
      severity: "High",
      explanation: profile.referenceStyleNotes,
      recommendedAction: "Add references and verify every source against the original work.",
      sectionNames: ["References"],
      ...sourced("references")
    },
    {
      key: "figure-table-captions",
      name: "Figure/table caption requirements",
      required: true,
      severity: "Low",
      explanation: profile.figureTableRules,
      recommendedAction: "Review all figure and table captions, permissions, source notes, and in-text callouts.",
      sectionNames: ["Figure captions", "Table captions"],
      ...sourced("figure-table-captions")
    },
    {
      key: "ethics",
      name: "Ethics statement requirement",
      required: profile.ethicsStatementRequired,
      severity: profile.ethicsStatementRequired ? "High" : "Low",
      explanation: metadata("ethics")?.details ?? (profile.ethicsStatementRequired ? "This profile requires an ethics statement." : "Ethics statement is not required by this profile unless the study context requires it."),
      recommendedAction: "Add the applicable approval, exemption, or not-applicable statement when required.",
      sectionNames: ["Ethics statement", "Declarations"],
      notApplicableExplanation: "Ethics statement is not required by this profile.",
      ...sourced("ethics")
    },
    {
      key: "supplementary-material",
      name: "Supplementary material notes",
      required: true,
      severity: "Low",
      explanation: profile.supplementaryMaterialNotes,
      recommendedAction: "Confirm whether supplementary files are present, needed, and cited consistently.",
      sectionNames: ["Supplementary material", "Supplementary information"],
      ...sourced("supplementary-material")
    }
  ];
}

function statementRule(key: string, name: string, required: boolean, sectionName: string, recommendedAction: string, source: Pick<Rule, "sourceUrl" | "lastCheckedDate" | "verificationStatus"> = {}, details?: string): Rule {
  return {
    key,
    name,
    required,
    severity: required ? "High" : "Low",
    explanation: details ?? `${name} requirement comes from the selected journal profile.`,
    recommendedAction,
    sectionNames: [sectionName, "Declarations"],
    notApplicableExplanation: `${name} is not required by this profile.`,
    ...source
  };
}

function evaluateRule(rule: Rule, input: JournalComplianceAgentInput, reviewId: string, now: string): JournalComplianceIssue {
  if (rule.key === "ai-use-disclosure" && input.aiDisclosure) {
    return evaluateAiDisclosureRule(rule, input, reviewId, now);
  }

  const hasText = rule.sectionNames?.some((sectionName) => sectionHasText(input.sections, sectionName)) ?? false;
  const status: ComplianceStatus = !rule.required ? "Not Applicable" : hasText ? "Needs Review" : "Missing";
  const explanation = status === "Not Applicable" ? rule.notApplicableExplanation ?? rule.explanation : rule.explanation;

  return {
    id: crypto.randomUUID(),
    reviewId,
    projectId: input.projectId,
    requirementKey: rule.key,
    requirementName: rule.name,
    status,
    severity: status === "Not Applicable" ? "Low" : rule.severity,
    explanation,
    recommendedAction: status === "Not Applicable" ? "No action required from this starter profile. Confirm the current journal guide before submission." : rule.recommendedAction,
    profileSource: input.profile.name,
    sourceUrl: rule.sourceUrl,
    lastCheckedDate: rule.lastCheckedDate,
    verificationStatus: rule.verificationStatus,
    resolved: status === "Not Applicable",
    createdAt: now,
    updatedAt: now
  };
}

function evaluateAiDisclosureRule(rule: Rule, input: JournalComplianceAgentInput, reviewId: string, now: string): JournalComplianceIssue {
  const disclosure = input.aiDisclosure;
  const status: ComplianceStatus = !rule.required
    ? "Not Applicable"
    : disclosure?.status === "Approved"
      ? "Complete"
      : disclosure && disclosure.status !== "Not Started"
        ? "Needs Review"
        : "Missing";

  return {
    id: crypto.randomUUID(),
    reviewId,
    projectId: input.projectId,
    requirementKey: rule.key,
    requirementName: rule.name,
    status,
    severity: status === "Complete" || status === "Not Applicable" ? "Low" : rule.severity,
    explanation: status === "Complete"
      ? "AI-use disclosure is approved in the ScholaSeal disclosure workflow. Authors must still verify the current journal AI policy."
      : rule.explanation,
    recommendedAction: status === "Complete"
      ? "Confirm the target journal's current AI-use disclosure instructions before submission."
      : rule.recommendedAction,
    profileSource: input.profile.name,
    sourceUrl: rule.sourceUrl,
    lastCheckedDate: rule.lastCheckedDate,
    verificationStatus: rule.verificationStatus,
    resolved: status === "Complete" || status === "Not Applicable",
    createdAt: now,
    updatedAt: now
  };
}

function sectionHasText(sections: ManuscriptSection[], name: string) {
  const normalizedName = normalize(name);
  return sections.some((section) => {
    const sectionName = normalize(section.name);
    return sectionName === normalizedName || sectionName.includes(normalizedName) || normalizedName.includes(sectionName);
  });
}

function sectionAliases(sectionName: string) {
  const aliases: Record<string, string[]> = {
    "Literature Review / Background": ["Literature Review / Background", "Literature Review", "Background"],
    Background: ["Background", "Literature Review / Background"],
    "Data availability": ["Data availability", "Data availability statement"],
    Declarations: ["Declarations", "Declaration of competing interests", "Funding statement", "AI-use disclosure"]
  };

  return aliases[sectionName] ?? [sectionName];
}

function summarizeCompliance(status: ComplianceStatus, issueCount: number, profileName: string, usedJournalRecord: boolean) {
  const sourceNote = usedJournalRecord
    ? " Journal database records still require author confirmation against current publisher and journal pages."
    : "";
  if (status === "Complete") {
    return `No missing deterministic compliance items found for ${profileName}. Author verification is still required.${sourceNote}`;
  }

  return `${issueCount} deterministic compliance items require attention for ${profileName}.${sourceNote}`;
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
