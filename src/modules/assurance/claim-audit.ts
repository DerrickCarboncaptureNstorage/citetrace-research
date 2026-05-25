import type { EvidenceItem, IssueSeverity } from "@/modules/core/types";

export type ClaimAuditIssue = {
  id: string;
  evidenceItemId: string;
  claimText: string;
  severity: IssueSeverity;
  issueTitle: string;
  explanation: string;
  recommendedFix: string;
};

export function buildClaimAuditIssues(evidenceItems: EvidenceItem[]): ClaimAuditIssue[] {
  return evidenceItems.flatMap((item) => {
    const issues: ClaimAuditIssue[] = [];
    const claimText = item.claim.trim() || "Blank claim row";

    if (!item.claim.trim()) {
      issues.push(issue(item, "Low", "Claim text missing", "This evidence row does not yet contain a claim.", "Add claim text only after the source and excerpt are verified.", claimText));
    }
    if (item.evidenceStrength === "Unsupported") {
      issues.push(issue(item, "Critical", "Unsupported claim", "The claim is marked Unsupported and should not be used in manuscript drafting.", "Add verified evidence, remove the claim, or keep it excluded from manuscript text.", claimText));
    }
    if (item.evidenceStrength === "Weak") {
      issues.push(issue(item, "High", "Weak evidence", "The claim is supported only weakly according to the current evidence row.", "Add stronger evidence or qualify the claim before author approval.", claimText));
    }
    if (item.claim.trim() && !item.doiOrUrl.trim()) {
      issues.push(issue(item, "High", "Missing source locator", "The claim has no DOI, URL, dataset link, or repository locator.", "Add a verified DOI, URL, dataset link, or repository reference.", claimText));
    }
    if (!item.sourceTitle.trim() || !item.authors.trim() || !item.year.trim()) {
      issues.push(issue(item, "Medium", "Incomplete source metadata", "Source title, authors, or year are missing.", "Complete source metadata without inventing missing details.", claimText));
    }
    if (!item.evidenceExcerpt.trim()) {
      issues.push(issue(item, "High", "Missing evidence excerpt", "The evidence row has no excerpt for author verification.", "Paste a short verified excerpt from the source or mark the row unsupported.", claimText));
    }
    if (item.needsAuthorReview) {
      issues.push(issue(item, "Medium", "Author verification required", "The evidence row still requires author review.", "Verify the claim wording, source metadata, and evidence excerpt before marking reviewed.", claimText));
    }

    return issues;
  });
}

function issue(item: EvidenceItem, severity: IssueSeverity, issueTitle: string, explanation: string, recommendedFix: string, claimText: string): ClaimAuditIssue {
  return {
    id: `${item.id}-${issueTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    evidenceItemId: item.id,
    claimText,
    severity,
    issueTitle,
    explanation,
    recommendedFix
  };
}
