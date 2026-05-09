import type { AgentResult, EvidenceItem, EvidenceProposal, EvidenceStrength, RetrievalMatch, RetrievalSource, SourceGroundedContextPacket } from "@/modules/core/types";

export type EvidenceAgentInput = {
  projectId: string;
  matches: RetrievalMatch[];
  contextPacket?: SourceGroundedContextPacket | null;
};

export type EvidenceAgentOutput = {
  proposals: EvidenceProposal[];
  rejected: Array<{ matchId: string; reason: string }>;
};

export function runEvidenceAgent(input: EvidenceAgentInput): AgentResult<EvidenceAgentOutput> {
  const proposals: EvidenceProposal[] = [];
  const rejected: Array<{ matchId: string; reason: string }> = [];

  input.matches.forEach((match) => {
    const result = createEvidenceProposalFromMatch(input.projectId, match);
    if (result.ok) {
      proposals.push(result.proposal);
    } else {
      rejected.push({ matchId: match.chunk.id, reason: result.reason });
    }
  });

  return {
    agentName: "EvidenceAgent",
    status: "completed",
    message: `Evidence Agent created ${proposals.length} draft proposals and rejected ${rejected.length} unsafe candidates. Suggestions are not manuscript claims until author reviewed.`,
    data: { proposals, rejected }
  };
}

export function createEvidenceProposalFromMatch(projectId: string, match: RetrievalMatch): { ok: true; proposal: EvidenceProposal } | { ok: false; reason: string } {
  const sourceTitle = match.source.title.trim();
  const evidenceExcerpt = match.evidenceExcerpt.trim() || match.chunk.content.trim();

  if (!sourceTitle) {
    return { ok: false, reason: "Rejected: no source metadata title exists for this retrieved chunk." };
  }

  if (!evidenceExcerpt) {
    return { ok: false, reason: "Rejected: no evidence excerpt exists for this retrieved chunk." };
  }

  const doiOrUrl = match.source.doi || match.source.url;
  const warnings: string[] = [
    "Draft evidence proposal only; author verification required before use."
  ];

  if (!doiOrUrl) {
    warnings.push("DOI/URL is missing. Marked for author review.");
  }

  if (evidenceExcerpt.length < 160 || match.score < 0.25) {
    warnings.push("Excerpt is short or retrieval confidence is low. Evidence strength reduced to Weak.");
  }

  const evidenceStrength = classifyEvidenceStrength(evidenceExcerpt, match.score, Boolean(doiOrUrl));

  return {
    ok: true,
    proposal: {
      id: crypto.randomUUID(),
      projectId,
      sourceChunkId: match.chunk.id,
      proposedClaim: extractConservativeClaim(evidenceExcerpt),
      sourceTitle,
      authors: match.source.authors,
      year: match.source.year,
      doiOrUrl,
      evidenceExcerpt,
      evidenceStrength,
      claimType: match.matchType === "keyword" ? "Background" : "Direct evidence",
      retrievalSource: mapRetrievalSource(match),
      authorVerificationRequired: true,
      authorVerified: false,
      needsAuthorReview: true,
      notes: warnings.join(" "),
      status: "Draft",
      warnings,
      createdAt: new Date().toISOString()
    }
  };
}

export function validateEvidenceProposal(proposal: EvidenceProposal): { valid: boolean; errors: string[]; warnings: string[]; normalized: EvidenceProposal } {
  const errors: string[] = [];
  const warnings = [...proposal.warnings];
  let normalized = { ...proposal };

  if (!proposal.sourceTitle.trim()) {
    errors.push("Source metadata is required before evidence can be proposed.");
  }

  if (!proposal.evidenceExcerpt.trim()) {
    errors.push("Evidence excerpt is required before evidence can be proposed.");
  }

  if (!proposal.doiOrUrl.trim()) {
    warnings.push("DOI/URL is missing. Author review remains required.");
    normalized = { ...normalized, needsAuthorReview: true, authorVerificationRequired: true };
  }

  if (proposal.evidenceExcerpt.trim().length < 160) {
    normalized = { ...normalized, evidenceStrength: "Weak" };
    warnings.push("Evidence excerpt is short. Evidence strength set to Weak.");
  }

  if (!proposal.authorVerified) {
    normalized = { ...normalized, needsAuthorReview: true };
  }

  return { valid: errors.length === 0, errors, warnings: Array.from(new Set(warnings)), normalized };
}

export function proposalToEvidenceItem(proposal: EvidenceProposal): EvidenceItem {
  const validation = validateEvidenceProposal(proposal);
  const normalized = validation.normalized;

  return {
    id: crypto.randomUUID(),
    projectId: normalized.projectId,
    claim: normalized.proposedClaim,
    sourceTitle: normalized.sourceTitle,
    authors: normalized.authors,
    year: normalized.year,
    doiOrUrl: normalized.doiOrUrl,
    evidenceExcerpt: normalized.evidenceExcerpt,
    evidenceStrength: normalized.evidenceStrength,
    claimType: normalized.claimType,
    needsAuthorReview: true,
    notes: [
      `Evidence Agent draft from ${normalized.retrievalSource}.`,
      normalized.notes,
      "Accepted into Evidence Matrix for author verification; not an approved manuscript claim."
    ].filter(Boolean).join(" ")
  };
}

function classifyEvidenceStrength(excerpt: string, score: number, hasDoiOrUrl: boolean): EvidenceStrength {
  if (excerpt.length < 160 || score < 0.25 || !hasDoiOrUrl) {
    return "Weak";
  }

  if (excerpt.length > 320 && score >= 0.7) {
    return "Strong";
  }

  return "Moderate";
}

function extractConservativeClaim(excerpt: string) {
  const firstSentence = excerpt
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .find((sentence) => sentence.trim().length > 20)
    ?.trim();

  return firstSentence ? firstSentence.slice(0, 500) : excerpt.replace(/\s+/g, " ").slice(0, 240);
}

function mapRetrievalSource(match: RetrievalMatch): RetrievalSource {
  if (match.source.sourceType === "PDF") return "Uploaded PDF";
  if (match.source.sourceType === "Dataset") return "Dataset";
  if (match.matchType === "vector" || match.matchType === "hybrid" || match.matchType === "keyword") return "RAG";
  return "Manual";
}
