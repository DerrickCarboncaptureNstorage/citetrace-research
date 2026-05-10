import type { DetectedManuscriptSection, ManuscriptIntakeFormat, ManuscriptIntakeMethod, ManuscriptIntakeResult, RawReferenceBlock, SourceDocument } from "@/modules/core/types";

export const manuscriptExtractionNotConfiguredMessage = "DOCX/PDF extraction is not configured yet. Paste text or upload TXT/Markdown for now.";

type ParseInput = {
  projectId: string;
  text: string;
  method: ManuscriptIntakeMethod;
  format: ManuscriptIntakeFormat;
  sourceDocument?: SourceDocument;
};

type SectionAlias = {
  canonical: string;
  patterns: RegExp[];
};

export type FutureClaimExtractionInput = {
  projectId: string;
  sections: DetectedManuscriptSection[];
};

export type FutureClaimExtractionResult = {
  status: "not_configured";
  message: string;
  proposedClaims: [];
};

export interface ClaimExtractionPreparationService {
  prepareClaimExtraction(input: FutureClaimExtractionInput): FutureClaimExtractionResult;
}

export class MvpClaimExtractionPreparationService implements ClaimExtractionPreparationService {
  prepareClaimExtraction(): FutureClaimExtractionResult {
    return {
      status: "not_configured",
      message: "Not implemented in MVP. Requires RAG/LLM integration.",
      proposedClaims: []
    };
  }
}

const sectionAliases: SectionAlias[] = [
  { canonical: "Abstract", patterns: [/^abstract$/i] },
  { canonical: "Keywords", patterns: [/^keywords?$/i] },
  { canonical: "Introduction", patterns: [/^introduction$/i] },
  { canonical: "Literature Review / Background", patterns: [/^(literature review|background|related work|literature review \/ background)$/i] },
  { canonical: "Methods", patterns: [/^(methods?|methodology|materials and methods|methods \/ methodology)$/i] },
  { canonical: "Results", patterns: [/^results$/i] },
  { canonical: "Discussion", patterns: [/^discussion$/i] },
  { canonical: "Conclusion", patterns: [/^(conclusions?|concluding remarks)$/i] },
  { canonical: "Limitations", patterns: [/^limitations?$/i] },
  { canonical: "References", patterns: [/^(references|bibliography|works cited)$/i] },
  { canonical: "Funding statement", patterns: [/^(funding|funding statement|financial support)$/i] },
  { canonical: "Declaration of competing interests", patterns: [/^(declaration of competing interests|competing interests|conflict of interest|conflicts of interest)$/i] },
  { canonical: "Data availability statement", patterns: [/^(data availability|data availability statement|availability of data)$/i] },
  { canonical: "Ethics statement", patterns: [/^(ethics statement|ethics approval|ethical approval)$/i] },
  { canonical: "AI-use disclosure", patterns: [/^(ai-use disclosure|ai use disclosure|artificial intelligence disclosure|generative ai disclosure)$/i] },
  { canonical: "Acknowledgements", patterns: [/^(acknowledgements|acknowledgments)$/i] },
  { canonical: "Supplementary materials", patterns: [/^(supplementary materials?|supplemental materials?|supporting information)$/i] }
];

export function parseManuscriptText(input: ParseInput): ManuscriptIntakeResult {
  const now = new Date().toISOString();
  const text = normalizeManuscriptText(input.text);
  const warnings: string[] = [];

  if (!text.trim()) {
    return {
      id: crypto.randomUUID(),
      projectId: input.projectId,
      sourceDocument: input.sourceDocument,
      method: input.method,
      format: input.format,
      status: "Failed",
      message: "No manuscript text was available for deterministic section extraction.",
      detectedSections: [],
      warnings: ["No text was extracted or pasted."],
      createdAt: now
    };
  }

  const blocks = splitBlocks(text);
  const headingMatches = findSectionHeadings(blocks);
  const detectedSections: DetectedManuscriptSection[] = [];

  const titleText = detectTitle(blocks, headingMatches[0]?.blockIndex);
  if (titleText) {
    detectedSections.push(section(input.projectId, "Title", titleText, input.method, "Medium"));
  }

  if (headingMatches.length === 0) {
    warnings.push("No standard manuscript headings were detected. The pasted text was placed into a Needs Review section.");
    detectedSections.push(section(input.projectId, "Manuscript text", text, input.method, "Low"));
  } else {
    for (let index = 0; index < headingMatches.length; index += 1) {
      const match = headingMatches[index];
      const next = headingMatches[index + 1];
      const contentBlocks = blocks.slice(match.blockIndex + 1, next?.blockIndex ?? blocks.length);
      const content = contentBlocks.join("\n\n").trim();
      if (!content) {
        warnings.push(`${match.name} heading was detected but no section text followed it.`);
        continue;
      }
      detectedSections.push(section(input.projectId, match.name, content, input.method, match.confidence));
    }
  }

  const referenceSection = detectedSections.find((item) => normalizeHeading(item.name) === "references");
  const rawReferenceBlock: RawReferenceBlock | undefined = referenceSection
    ? {
        id: crypto.randomUUID(),
        projectId: input.projectId,
        rawText: referenceSection.text,
        parserStatus: "Detected",
        createdAt: now
      }
    : undefined;

  if (rawReferenceBlock) {
    warnings.push("Reference-list block detected as raw text only. Structured metadata and DOI lookup are deferred.");
  }

  return {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    sourceDocument: input.sourceDocument,
    method: input.method,
    format: input.format,
    status: detectedSections.length > 0 ? "Extracted" : "Failed",
    message: detectedSections.length > 0
      ? `${detectedSections.length} manuscript section(s) detected. Extracted sections require author review.`
      : "No manuscript sections were detected.",
    detectedSections,
    rawReferenceBlock,
    warnings,
    createdAt: now
  };
}

export function createNotConfiguredIntakeResult(projectId: string, format: ManuscriptIntakeFormat, sourceDocument?: SourceDocument): ManuscriptIntakeResult {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    projectId,
    sourceDocument,
    method: "Upload",
    format,
    status: "Not configured",
    message: manuscriptExtractionNotConfiguredMessage,
    detectedSections: [],
    warnings: [manuscriptExtractionNotConfiguredMessage],
    createdAt: now
  };
}

export function detectedSectionToManuscriptSection(section: DetectedManuscriptSection) {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    projectId: section.projectId,
    name: section.name,
    draftText: section.text,
    linkedEvidenceCount: 0,
    unsupportedClaimCount: 0,
    authorReviewStatus: "Needs Review" as const,
    lastUpdated: now
  };
}

export function inferManuscriptFormat(fileName: string, mimeType = ""): ManuscriptIntakeFormat {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (extension === "txt" || mimeType.startsWith("text/plain")) return "TXT";
  if (extension === "md" || extension === "markdown" || mimeType.includes("markdown")) return "Markdown";
  if (extension === "docx" || mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "DOCX";
  if (extension === "pdf" || mimeType === "application/pdf") return "PDF";
  return "Unsupported";
}

function section(projectId: string, name: string, text: string, source: ManuscriptIntakeMethod, confidence: "High" | "Medium" | "Low"): DetectedManuscriptSection {
  return {
    id: crypto.randomUUID(),
    projectId,
    originalName: name,
    name,
    text,
    status: "Pending Review",
    authorReviewStatus: "Needs Review",
    confidence,
    source,
    notes: "Extracted sections require author review."
  };
}

function detectTitle(blocks: string[], firstHeadingIndex?: number) {
  const candidates = blocks.slice(0, firstHeadingIndex ?? Math.min(blocks.length, 3));
  const title = candidates.find((block) => {
    const normalized = normalizeHeading(block);
    if (!block.trim() || normalized.length > 180) return false;
    return !sectionAliases.some((alias) => alias.patterns.some((pattern) => pattern.test(normalized)));
  });
  return title?.replace(/^title\s*:\s*/i, "").trim();
}

function findSectionHeadings(blocks: string[]) {
  const matches: Array<{ blockIndex: number; name: string; confidence: "High" | "Medium" | "Low" }> = [];
  blocks.forEach((block, blockIndex) => {
    const normalized = normalizeHeading(block);
    if (!normalized || normalized.length > 90) return;
    for (const alias of sectionAliases) {
      if (alias.patterns.some((pattern) => pattern.test(normalized))) {
        matches.push({ blockIndex, name: alias.canonical, confidence: "High" });
        return;
      }
      const numbered = normalized.replace(/^\d+(\.\d+)*\.?\s+/, "");
      if (alias.patterns.some((pattern) => pattern.test(numbered))) {
        matches.push({ blockIndex, name: alias.canonical, confidence: "Medium" });
        return;
      }
    }
  });
  return matches;
}

function splitBlocks(text: string) {
  return normalizeManuscriptText(text)
    .split(/\n{2,}/)
    .map((block) => block.trim().replace(/^#{1,6}\s*/, ""))
    .filter(Boolean);
}

function normalizeHeading(text: string) {
  return text.trim().replace(/^#{1,6}\s*/, "").replace(/:$/, "").replace(/\s+/g, " ").toLowerCase();
}

function normalizeManuscriptText(text: string) {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
}
