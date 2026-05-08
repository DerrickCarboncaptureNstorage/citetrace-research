import type { ChecklistItem, EvidenceItem, IntegrityIssue, ManuscriptSection } from "@/modules/core/types";

export function runDeterministicIntegrityReview(input: {
  evidenceItems: EvidenceItem[];
  sections: ManuscriptSection[];
  checklistItems: ChecklistItem[];
}): IntegrityIssue[] {
  const issues: IntegrityIssue[] = [];

  input.evidenceItems.forEach((item) => {
    if (item.evidenceStrength === "Unsupported") {
      issues.push({
        id: `unsupported-${item.id}`,
        severity: "High",
        issueTitle: "Unsupported evidence row",
        explanation: "A claim is marked Unsupported and should not be used as a manuscript claim until verified.",
        recommendedFix: "Remove the claim, add a verified source, or mark it as an author result with supporting data."
      });
    }
    if (item.claim.trim() && !item.doiOrUrl.trim()) {
      issues.push({
        id: `missing-source-${item.id}`,
        severity: "High",
        issueTitle: "Claim has no DOI or URL",
        explanation: "A claim cannot be traced to a source identifier or accessible location.",
        recommendedFix: "Add a DOI, URL, dataset link, or repository reference verified by the author."
      });
    }
    if (item.evidenceStrength === "Weak") {
      issues.push({
        id: `weak-${item.id}`,
        severity: "Medium",
        issueTitle: "Weak evidence strength",
        explanation: "A weakly supported claim may need stronger sources or careful qualification.",
        recommendedFix: "Add stronger evidence, soften the claim, or move it to background context."
      });
    }
  });

  input.sections.forEach((section) => {
    if (!section.draftText.trim()) {
      issues.push({
        id: `empty-${section.id}`,
        severity: section.name === "References" ? "High" : "Medium",
        issueTitle: `${section.name} is empty`,
        explanation: "The manuscript section has no author-reviewed draft text.",
        recommendedFix: "Draft the section and link major claims to verified evidence."
      });
    }
    if (section.authorReviewStatus !== "Approved") {
      issues.push({
        id: `approval-${section.id}`,
        severity: "Low",
        issueTitle: `${section.name} not approved by author`,
        explanation: "Author review is required before manuscript submission.",
        recommendedFix: "Review the section, resolve unsupported claims, then mark it Approved."
      });
    }
  });

  ["AI-use disclosure", "Data availability statement", "Declaration of competing interests", "Funding statement", "References"].forEach((required) => {
    const section = input.sections.find((item) => item.name === required);
    if (!section?.draftText.trim()) {
      issues.push({
        id: `required-${required}`,
        severity: "High",
        issueTitle: `Missing ${required}`,
        explanation: "Journal and research integrity workflows require this statement to be author verified.",
        recommendedFix: `Add a truthful ${required.toLowerCase()} before submission.`
      });
    }
  });

  input.checklistItems
    .filter((item) => item.status === "Missing")
    .forEach((item) => {
      issues.push({
        id: `checklist-${item.id}`,
        severity: "Medium",
        issueTitle: `Checklist item missing: ${item.requirementName}`,
        explanation: item.notes,
        recommendedFix: item.recommendedAction
      });
    });

  return issues;
}
