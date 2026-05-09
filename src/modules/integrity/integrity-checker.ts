import type { AuditLogEvent, ChecklistItem, DocumentChunk, EvidenceItem, IntegrityCategory, IntegrityIssue, IntegrityReviewResult, IssueSeverity, JournalComplianceReview, ManuscriptSection, RetrievalMatch, SourceDocument, SourceGroundedContextPacket } from "@/modules/core/types";

export type IntegrityReviewInput = {
  projectId?: string;
  evidenceItems: EvidenceItem[];
  sections: ManuscriptSection[];
  checklistItems: ChecklistItem[];
  sourceDocuments?: SourceDocument[];
  documentChunks?: DocumentChunk[];
  retrievalMatches?: RetrievalMatch[];
  contextPacket?: SourceGroundedContextPacket | null;
  complianceReview?: JournalComplianceReview;
  auditEvents?: AuditLogEvent[];
};

export function runIntegrityAgentReview(input: IntegrityReviewInput): IntegrityReviewResult {
  const issues: IntegrityIssue[] = [];

  input.evidenceItems.forEach((item) => {
    if (item.evidenceStrength === "Unsupported") {
      issues.push(issue("Critical", "Evidence", `unsupported-${item.id}`, "Unsupported evidence row", "A claim is marked Unsupported and should not be used as a manuscript claim until verified.", "Remove the claim, add a verified source, or mark it as an author result with supporting data.", item.id));
    }
    if (item.evidenceStrength === "Weak") {
      issues.push(issue("High", "Evidence", `weak-${item.id}`, "Weak evidence strength", "A weakly supported claim may need stronger sources or careful qualification.", "Add stronger evidence, soften the claim, or move it to background context.", item.id));
    }
    if (item.claim.trim() && !item.doiOrUrl.trim()) {
      issues.push(issue("High", "Citation", `missing-source-${item.id}`, "Evidence item has no DOI or URL", "A claim cannot be traced to a source identifier or accessible location.", "Add a DOI, URL, dataset link, or repository reference verified by the author.", item.id));
    }
    if (item.needsAuthorReview) {
      issues.push(issue("Medium", "Author Review", `unverified-evidence-${item.id}`, "Evidence item not author verified", "The evidence row is still marked as needing author review.", "Verify the source, excerpt, and claim wording before marking it reviewed.", item.id));
    }
    if (looksGeneratedOrProposed(item) && !item.needsAuthorReview) {
      issues.push(issue("Critical", "Responsible AI", `agent-output-unreviewed-${item.id}`, "Agent-assisted evidence is not marked for author review", "Generated or proposed evidence content must remain author-review required until the author approves it.", "Restore author-review-required status and verify the source excerpt before use.", item.id));
    }
  });

  input.sections.forEach((section) => {
    if (!section.draftText.trim()) {
      issues.push(issue(section.name === "References" ? "High" : "Medium", "Manuscript Completeness", `empty-${section.id}`, `${section.name} is empty`, "The manuscript section has no author-reviewed draft text.", "Draft the section and link major claims to verified evidence.", section.id));
    }
    if (section.linkedEvidenceCount === 0 && section.draftText.trim()) {
      issues.push(issue("Medium", "Evidence", `no-linked-evidence-${section.id}`, `${section.name} has no linked evidence`, "A drafted manuscript section has no linked evidence count.", "Link major claims in the section to evidence rows or author-owned results.", section.id));
    }
    if (section.unsupportedClaimCount > 0) {
      issues.push(issue("High", "Evidence", `unsupported-claims-${section.id}`, `${section.name} has unsupported claim warnings`, "The section has one or more unsupported claim warnings.", "Resolve unsupported claims before author approval.", section.id));
    }
    if (section.authorReviewStatus === "Drafted" || section.authorReviewStatus === "Needs Review" || section.authorReviewStatus === "Not started") {
      issues.push(issue("Low", "Author Review", `approval-${section.id}`, `${section.name} not approved by author`, "Author review is required before manuscript submission.", "Review the section, resolve unsupported claims, then mark it Approved.", section.id));
    }
  });

  requiredStatements.forEach((required) => {
    const section = input.sections.find((item) => item.name === required);
    if (!section?.draftText.trim()) {
      issues.push(issue("High", required === "AI-use disclosure" ? "Responsible AI" : "Manuscript Completeness", `required-${slug(required)}`, `Missing ${required}`, "Journal and research integrity workflows require this statement to be author verified.", `Add a truthful ${required.toLowerCase()} before submission.`));
    }
  });

  input.checklistItems
    .filter((item) => item.status === "Missing")
    .forEach((item) => {
      issues.push(issue("Medium", "Journal Compliance", `checklist-${item.id}`, `Checklist item missing: ${item.requirementName}`, item.notes, item.recommendedAction, item.id));
    });

  input.complianceReview?.issues
    .filter((item) => !item.resolved && (item.status === "Missing" || item.status === "Needs Review"))
    .forEach((item) => {
      issues.push(issue(item.severity === "Critical" ? "Critical" : item.severity, "Journal Compliance", `compliance-${item.id}`, `Unresolved journal compliance issue: ${item.requirementName}`, item.explanation, item.recommendedAction, item.id));
    });

  if ((input.retrievalMatches?.length ?? 0) > 0 && !hasAudit(input.auditEvents, "evidence item accepted")) {
    issues.push(issue("Medium", "Author Review", "retrieval-without-evidence-acceptance", "Retrieval results have not been accepted into reviewed evidence", "Retrieved chunks are available, but no evidence acceptance audit event was found.", "Review retrieved excerpts in the Evidence Agent and accept only verified evidence into the Evidence Matrix."));
  }

  if (input.contextPacket && !hasAudit(input.auditEvents, "retrieval run")) {
    issues.push(issue("Medium", "Auditability", "context-packet-without-retrieval-audit", "Context packet has no retrieval audit event", "A context packet is present, but the audit trail does not show a retrieval run.", "Run retrieval through the RAG Pipeline so audit events record the context source."));
  }

  const proposedAuditCount = countAudit(input.auditEvents, "proposed evidence item created");
  const acceptedOrRejectedCount = countAudit(input.auditEvents, "evidence item accepted") + countAudit(input.auditEvents, "evidence item rejected");
  if (proposedAuditCount > acceptedOrRejectedCount) {
    issues.push(issue("Medium", "Auditability", "unresolved-proposed-evidence-audit", "Proposed evidence outputs lack accept/reject audit closure", "The audit trail shows proposed evidence items without matching acceptance or rejection events.", "Accept or reject each Evidence Agent proposal after author review."));
  }

  if (input.evidenceItems.length > 0 && !hasAudit(input.auditEvents, "evidence items saved") && !hasAudit(input.auditEvents, "evidence item accepted")) {
    issues.push(issue("Low", "Auditability", "evidence-without-save-audit", "Evidence matrix changes lack audit confirmation", "Evidence rows exist, but no evidence-save or proposal-acceptance audit event was found.", "Save evidence changes and keep the audit trail current."));
  }

  if ((input.sourceDocuments?.length ?? 0) > 0 && (input.documentChunks?.length ?? 0) === 0) {
    issues.push(issue("Low", "Auditability", "sources-without-chunks", "Sources have not been chunked for retrieval traceability", "Source metadata exists but no document chunks are available for retrieval traceability.", "Run ingestion/chunking for text-based sources where appropriate."));
  }

  const severitySummary = summarizeBySeverity(issues);
  const categorySummary = summarizeByCategory(issues);
  const score = calculateIntegrityScore(severitySummary);

  return {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    reviewType: "MVP deterministic integrity review",
    status: "Completed",
    score,
    scoreExplanation: explainScore(score, severitySummary),
    issues,
    severitySummary,
    categorySummary,
    createdAt: new Date().toISOString()
  };
}

export function runDeterministicIntegrityReview(input: IntegrityReviewInput): IntegrityIssue[] {
  return runIntegrityAgentReview(input).issues;
}

const requiredStatements = [
  "AI-use disclosure",
  "Data availability statement",
  "Declaration of competing interests",
  "Funding statement",
  "References"
] as const;

function issue(severity: IssueSeverity, category: IntegrityCategory, id: string, issueTitle: string, explanation: string, recommendedFix: string, relatedId?: string): IntegrityIssue {
  return { id, severity, category, issueTitle, explanation, recommendedFix, relatedId };
}

function looksGeneratedOrProposed(item: EvidenceItem) {
  const haystack = `${item.notes} ${item.claim}`.toLowerCase();
  return haystack.includes("evidence agent") || haystack.includes("draft") || haystack.includes("proposed");
}

function hasAudit(events: AuditLogEvent[] | undefined, action: string) {
  return countAudit(events, action) > 0;
}

function countAudit(events: AuditLogEvent[] | undefined, action: string) {
  return events?.filter((event) => event.action.toLowerCase() === action.toLowerCase()).length ?? 0;
}

function summarizeBySeverity(issues: IntegrityIssue[]): Record<IssueSeverity, number> {
  return {
    Critical: issues.filter((item) => item.severity === "Critical").length,
    High: issues.filter((item) => item.severity === "High").length,
    Medium: issues.filter((item) => item.severity === "Medium").length,
    Low: issues.filter((item) => item.severity === "Low").length
  };
}

function summarizeByCategory(issues: IntegrityIssue[]): Record<IntegrityCategory, number> {
  return {
    Evidence: issues.filter((item) => item.category === "Evidence").length,
    Citation: issues.filter((item) => item.category === "Citation").length,
    "Journal Compliance": issues.filter((item) => item.category === "Journal Compliance").length,
    "Responsible AI": issues.filter((item) => item.category === "Responsible AI").length,
    "Manuscript Completeness": issues.filter((item) => item.category === "Manuscript Completeness").length,
    Auditability: issues.filter((item) => item.category === "Auditability").length,
    "Author Review": issues.filter((item) => item.category === "Author Review").length
  };
}

function calculateIntegrityScore(summary: Record<IssueSeverity, number>) {
  const penalty = summary.Critical * 25 + summary.High * 12 + summary.Medium * 6 + summary.Low * 2;
  return Math.max(0, Math.min(100, 100 - penalty));
}

function explainScore(score: number, summary: Record<IssueSeverity, number>) {
  return `Deterministic MVP score ${score}/100. Penalties: Critical ${summary.Critical} x25, High ${summary.High} x12, Medium ${summary.Medium} x6, Low ${summary.Low} x2. This is not a peer-review prediction or publication guarantee.`;
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
