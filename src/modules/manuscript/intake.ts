import type { DetectedManuscriptSection, DocumentExtractionResult, ManuscriptIntakeFormat, ManuscriptIntakeMethod, ManuscriptIntakeResult, RawReferenceBlock, SourceDocument } from "@/modules/core/types";

export const manuscriptExtractionNotConfiguredMessage = "DOCX/PDF extraction is not configured yet. Paste text or upload TXT/Markdown for now.";

type ParseInput = {
  projectId: string;
  text: string;
  method: ManuscriptIntakeMethod;
  format: ManuscriptIntakeFormat;
  sourceDocument?: SourceDocument;
  articleType?: string;
  researchField?: string;
  documentExtraction?: DocumentExtractionResult;
};

type HeadingMatch = {
  lineIndex: number;
  originalHeading: string;
  normalizedSectionType: string;
  displayName: string;
  confidence: "High" | "Medium" | "Low";
  extractionBasis: string;
};

type SectionAlias = {
  canonical: string;
  family: string;
  patterns: RegExp[];
};

export type SmartExtractionProviderInput = ParseInput;

export type SmartExtractionProviderResult = {
  status: "not_configured";
  message: string;
  result: null;
};

export interface SmartManuscriptExtractionProvider {
  extract(input: SmartExtractionProviderInput): Promise<SmartExtractionProviderResult>;
}

export class NoopSmartManuscriptExtractionProvider implements SmartManuscriptExtractionProvider {
  async extract(input: SmartExtractionProviderInput): Promise<SmartExtractionProviderResult> {
    void input;
    return {
      status: "not_configured",
      message: "Advanced manuscript extraction provider is not configured. ScholaSeal is using deterministic smart extraction only.",
      result: null
    };
  }
}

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
  alias("Title", "front_matter", ["title"]),
  alias("Abstract", "front_matter", ["abstract", "summary"]),
  alias("Keywords", "front_matter", ["keywords?", "key words"]),
  alias("Introduction", "standard", ["introduction", "overview"]),
  alias("Literature Review / Background", "standard", ["literature review", "background", "related work", "literature", "current state of knowledge"]),
  alias("Materials and Methods", "standard", ["materials and methods"]),
  alias("Methods", "standard", ["methods?", "methodology", "methods / methodology", "approach"]),
  alias("Study Area", "standard", ["study area", "site description"]),
  alias("Data and Methods", "standard", ["data and methods", "data sources and methods"]),
  alias("Results and Discussion", "standard", ["results and discussion", "findings and discussion"]),
  alias("Results", "standard", ["results", "findings"]),
  alias("Discussion and Implications", "standard", ["discussion and implications"]),
  alias("Discussion", "standard", ["discussion"]),
  alias("Conclusion", "standard", ["conclusions?", "concluding remarks"]),
  alias("Limitations", "standard", ["limitations?", "risks and limitations"]),
  alias("Review Scope", "review", ["review scope", "scope of review"]),
  alias("Literature Search", "review", ["literature search"]),
  alias("Search Strategy", "review", ["search strategy"]),
  alias("Inclusion and Exclusion Criteria", "review", ["inclusion and exclusion criteria"]),
  alias("Eligibility Criteria", "review", ["eligibility criteria"]),
  alias("Inclusion Criteria", "review", ["inclusion criteria"]),
  alias("Exclusion Criteria", "review", ["exclusion criteria"]),
  alias("Screening and Selection", "review", ["screening and selection", "study selection"]),
  alias("Data Extraction", "review", ["data extraction"]),
  alias("Quality Appraisal", "review", ["quality appraisal", "quality assessment"]),
  alias("Risk of Bias", "review", ["risk of bias"]),
  alias("PRISMA Flow", "review", ["prisma flow", "prisma"]),
  alias("Study Characteristics", "review", ["study characteristics"]),
  alias("Synthesis", "review", ["synthesis", "thematic synthesis"]),
  alias("Main Themes", "review", ["main themes", "themes"]),
  alias("Thematic Discussion", "review", ["thematic discussion"]),
  alias("Research Gaps", "review", ["research gaps"]),
  alias("Future Directions", "review", ["future directions"]),
  alias("Theoretical Framework", "conceptual", ["theoretical framework"]),
  alias("Conceptual Framework", "conceptual", ["conceptual framework"]),
  alias("Theory Development", "conceptual", ["theory development"]),
  alias("Model Development", "conceptual", ["model development"]),
  alias("Proposition Development", "conceptual", ["proposition development", "propositions"]),
  alias("Implications", "conceptual", ["implications"]),
  alias("Study Context", "case", ["study context"]),
  alias("Case Background", "case", ["case background"]),
  alias("Case Description", "case", ["case description"]),
  alias("Lessons Learned", "case", ["lessons learned"]),
  alias("Problem Statement", "technical", ["problem statement"]),
  alias("System Design", "technical", ["system design"]),
  alias("Materials", "technical", ["materials"]),
  alias("Experimental Setup", "technical", ["experimental setup"]),
  alias("Model Description", "technical", ["model description"]),
  alias("Parameters", "technical", ["parameters", "settings"]),
  alias("Assumptions", "technical", ["assumptions"]),
  alias("Validation", "technical", ["validation"]),
  alias("Performance Evaluation", "technical", ["performance evaluation", "evaluation", "experiments / evaluation"]),
  alias("Case Presentation", "medical", ["case presentation"]),
  alias("Patient Information", "medical", ["patient information"]),
  alias("Clinical Findings", "medical", ["clinical findings"]),
  alias("Diagnostic Assessment", "medical", ["diagnostic assessment"]),
  alias("Therapeutic Intervention", "medical", ["therapeutic intervention"]),
  alias("Follow-up and Outcomes", "medical", ["follow-up and outcomes", "follow up and outcomes"]),
  alias("Patient Consent", "medical", ["patient consent", "consent"]),
  alias("Executive Summary", "policy", ["executive summary"]),
  alias("Policy Context", "policy", ["policy context"]),
  alias("Evidence Base", "policy", ["evidence base"]),
  alias("Options / Alternatives", "policy", ["options / alternatives", "options", "alternatives"]),
  alias("Recommendations", "policy", ["recommendations"]),
  alias("Implementation Considerations", "policy", ["implementation considerations"]),
  alias("Context", "humanities", ["context"]),
  alias("Argument", "humanities", ["argument"]),
  alias("Analysis", "humanities", ["analysis"]),
  alias("Interpretation", "humanities", ["interpretation"]),
  alias("Appendices", "end_matter", ["appendices?", "appendix [a-z0-9]+"]),
  alias("References", "end_matter", ["references", "bibliography", "works cited"]),
  alias("Funding statement", "end_matter", ["funding", "funding statement", "financial support"]),
  alias("Acknowledgements", "end_matter", ["acknowledgements", "acknowledgments"]),
  alias("Declaration of competing interests", "end_matter", ["declaration of competing interests", "competing interests", "conflict of interest", "conflicts of interest"]),
  alias("Ethics statement", "end_matter", ["ethics statement", "ethics approval", "ethical approval"]),
  alias("Data availability statement", "end_matter", ["data availability", "data availability statement", "availability of data"]),
  alias("Code availability", "end_matter", ["code availability"]),
  alias("Author contributions", "end_matter", ["author contributions"]),
  alias("AI-use disclosure", "end_matter", ["ai-use disclosure", "ai use disclosure", "artificial intelligence disclosure", "generative ai disclosure"]),
  alias("Supplementary materials", "end_matter", ["supplementary materials?", "supplemental materials?", "supporting information"])
];

const expectedSectionsByArticleType: Array<{ test: RegExp; sections: string[] }> = [
  { test: /systematic|scoping/i, sections: ["Abstract", "Introduction", "Search Strategy", "Eligibility Criteria", "Screening and Selection", "Data Extraction", "Synthesis", "Limitations", "Conclusion", "References"] },
  { test: /narrative/i, sections: ["Abstract", "Introduction", "Background", "Review Scope", "Main Themes", "Research Gaps", "Future Directions", "Conclusion", "References"] },
  { test: /review/i, sections: ["Abstract", "Introduction", "Review Scope", "Literature Search", "Thematic Synthesis", "Current State of Knowledge", "Research Gaps", "Future Directions", "Conclusion", "References"] },
  { test: /theoretical|conceptual/i, sections: ["Introduction", "Background", "Theoretical Framework", "Conceptual Framework", "Theory Development", "Discussion", "Implications", "Limitations", "Conclusion", "References"] },
  { test: /case study/i, sections: ["Background", "Study Context", "Case Description", "Methods", "Findings", "Lessons Learned", "Discussion", "Conclusion", "References"] },
  { test: /case report|clinical/i, sections: ["Abstract", "Introduction", "Case Presentation", "Patient Information", "Clinical Findings", "Diagnostic Assessment", "Therapeutic Intervention", "Follow-up and Outcomes", "Discussion", "Patient Consent", "Conclusion", "References"] },
  { test: /technical|engineering/i, sections: ["Problem Statement", "System Design", "Materials", "Experimental Setup", "Model Description", "Parameters", "Assumptions", "Validation", "Performance Evaluation", "Results", "Discussion", "Conclusion", "References"] },
  { test: /policy|position/i, sections: ["Executive Summary", "Introduction", "Policy Context", "Problem Statement", "Evidence Base", "Options / Alternatives", "Recommendations", "Implementation Considerations", "Risks and Limitations", "Conclusion", "References"] },
  { test: /humanities|social/i, sections: ["Introduction", "Context", "Literature", "Argument", "Analysis", "Interpretation", "Discussion", "Conclusion", "References"] },
  { test: /thesis|dissertation/i, sections: ["Abstract", "Introduction", "Literature Review", "Methodology", "Results", "Discussion", "Conclusion", "References", "Appendices"] },
  { test: /conference/i, sections: ["Abstract", "Introduction", "Related Work", "Methods / Approach", "Experiments / Evaluation", "Results", "Discussion", "Conclusion", "References"] },
  { test: /research|empirical|article/i, sections: ["Title", "Abstract", "Keywords", "Introduction", "Literature Review / Background", "Methods", "Results", "Discussion", "Conclusion", "References"] }
];

export function parseManuscriptText(input: ParseInput): ManuscriptIntakeResult {
  const now = new Date().toISOString();
  const text = normalizeManuscriptText(input.text);
  const warnings: string[] = ["Smart extraction structures existing manuscript text. It does not write, submit, or verify the manuscript."];

  if (!text.trim()) {
    return {
      id: crypto.randomUUID(),
      projectId: input.projectId,
      sourceDocument: input.sourceDocument,
      method: input.method,
      format: input.format,
      status: "Failed",
      message: "No manuscript text was available for deterministic smart extraction.",
      detectedSections: [],
      confidenceSummary: emptyConfidenceSummary(),
      citationMetadata: emptyCitationMetadata(),
      extractionMode: "deterministic_smart",
      warnings: ["No text was extracted or pasted."],
      createdAt: now
    };
  }

  const lines = text.split("\n");
  const headingMatches = input.documentExtraction?.detectedHeadings.length
    ? headingMatchesFromDocumentExtraction(input.documentExtraction, lines)
    : findSectionHeadings(lines);
  let detectedSections = headingMatches.length > 0
    ? extractHeadingSections(input, lines, headingMatches)
    : extractUnstructuredSections(input, text, lines, warnings);

  detectedSections = maybeAddTitle(input, lines, headingMatches, detectedSections);
  detectedSections = detectedSections.sort((a, b) => a.order - b.order).map((section, index) => ({ ...section, order: index + 1 }));

  const rawReferenceBlock = detectRawReferenceBlock(input.projectId, detectedSections, text);
  if (rawReferenceBlock) {
    warnings.push("Reference-list block detected as raw text only. Structured metadata and DOI lookup are deferred.");
  }

  const citationMetadata = detectCitationMetadata(text);
  if (citationMetadata.inTextCitationCount > 0) {
    warnings.push(`${citationMetadata.inTextCitationCount} in-text citation pattern(s) detected as metadata only. Citations need verification.`);
  }

  const expectedMissingSections = expectedMissing(input, detectedSections);
  if (expectedMissingSections.length > 0) {
    warnings.push(`${expectedMissingSections.length} expected section(s) appear missing for the selected article type or field. No missing sections were generated.`);
  }

  if (detectedSections.length === 1 && detectedSections[0].normalizedSectionType === "Custom Section") {
    warnings.push("Only one custom section was detected. Preserve or add headings, use manual section splitting, or save it as Needs Review.");
  }

  const confidenceSummary = summarizeConfidence(detectedSections);

  return {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    sourceDocument: input.sourceDocument,
    method: input.method,
    format: input.format,
    status: detectedSections.length > 0 ? "Extracted" : "Failed",
    message: detectedSections.length > 0
      ? `${detectedSections.length} manuscript section(s) structured by deterministic smart extraction. Extracted sections require author review.`
      : "No manuscript sections were detected.",
    detectedSections,
    rawReferenceBlock,
    confidenceSummary,
    citationMetadata,
    documentExtraction: input.documentExtraction,
    extractionMode: "deterministic_smart",
    expectedMissingSections,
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
    confidenceSummary: emptyConfidenceSummary(),
    citationMetadata: emptyCitationMetadata(),
    documentExtraction: undefined,
    extractionMode: "deterministic_smart",
    warnings: [manuscriptExtractionNotConfiguredMessage],
    createdAt: now
  };
}

function headingMatchesFromDocumentExtraction(extraction: DocumentExtractionResult, lines: string[]): HeadingMatch[] {
  const matches: HeadingMatch[] = [];
  let searchFrom = 0;
  for (const heading of extraction.detectedHeadings) {
    const lineIndex = findLineIndex(lines, heading.text, searchFrom);
    if (lineIndex < 0) continue;
    const known = matchKnownHeading(cleanHeading(heading.text));
    matches.push({
      lineIndex,
      originalHeading: heading.text,
      normalizedSectionType: known?.canonical ?? "Custom Section",
      displayName: heading.text,
      confidence: known ? "High" : "Medium",
      extractionBasis: known ? `Heading block from ${extraction.extractionMethod} matched ${known.canonical}.` : `Heading block from ${extraction.extractionMethod} preserved as a custom section.`
    });
    searchFrom = lineIndex + 1;
  }
  return removeDuplicateAdjacentHeadings(matches);
}

function findLineIndex(lines: string[], needle: string, start: number) {
  const normalizedNeedle = normalizeHeading(needle);
  for (let index = start; index < lines.length; index += 1) {
    if (normalizeHeading(cleanHeading(lines[index] ?? "")) === normalizedNeedle || normalizeHeading(lines[index] ?? "") === normalizedNeedle) {
      return index;
    }
  }
  return -1;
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
  if (extension === "csv" || mimeType.includes("csv")) return "TXT";
  if (extension === "docx" || mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "DOCX";
  if (extension === "pdf" || mimeType === "application/pdf") return "PDF";
  return "Unsupported";
}

function extractHeadingSections(input: ParseInput, lines: string[], headings: HeadingMatch[]): DetectedManuscriptSection[] {
  const sections: DetectedManuscriptSection[] = [];
  headings.forEach((heading, index) => {
    const next = headings[index + 1];
    const contentLines = lines.slice(heading.lineIndex + 1, next?.lineIndex ?? lines.length);
    const content = contentLines.join("\n").trim();
    if (!content) return;
    sections.push(section({
      projectId: input.projectId,
      originalHeading: heading.originalHeading,
      name: heading.displayName,
      normalizedSectionType: heading.normalizedSectionType,
      text: content,
      source: input.method,
      confidence: heading.confidence,
      extractionBasis: heading.extractionBasis,
      order: heading.lineIndex + 1,
      startLine: heading.lineIndex + 1,
      endLine: next?.lineIndex ?? lines.length,
      warning: heading.normalizedSectionType === "Custom Section" ? "Non-standard heading preserved as a custom section. Author review required." : undefined
    }));
  });
  return sections;
}

function extractUnstructuredSections(input: ParseInput, text: string, lines: string[], warnings: string[]): DetectedManuscriptSection[] {
  warnings.push("No clear manuscript headings were detected. ScholaSeal used deterministic text cues to propose likely sections for author review.");
  const paragraphs = splitParagraphs(text);
  const sections: DetectedManuscriptSection[] = [];
  const title = detectTitleFromLines(lines);
  let cursor = 0;

  if (title) {
    sections.push(section({
      projectId: input.projectId,
      originalHeading: "Possible title",
      name: "Title",
      normalizedSectionType: "Title",
      text: title,
      source: input.method,
      confidence: "Medium",
      extractionBasis: "First short non-empty line was treated as a possible title.",
      order: 1,
      warning: "Title detection is heuristic and needs author confirmation."
    }));
    cursor = paragraphs.findIndex((paragraph) => paragraph.includes(title)) + 1;
    if (cursor < 0) cursor = 0;
  }

  const buckets = new Map<string, { name: string; text: string[]; confidence: "High" | "Medium" | "Low"; basis: string }>();
  paragraphs.slice(cursor).forEach((paragraph) => {
    const classification = classifyParagraph(paragraph);
    const current = buckets.get(classification.name) ?? { name: classification.name, text: [], confidence: classification.confidence, basis: classification.basis };
    current.text.push(paragraph);
    if (classification.confidence === "Low") current.confidence = "Low";
    buckets.set(classification.name, current);
  });

  Array.from(buckets.values()).forEach((bucket, index) => {
    sections.push(section({
      projectId: input.projectId,
      originalHeading: `Proposed ${bucket.name}`,
      name: bucket.name,
      normalizedSectionType: bucket.name,
      text: bucket.text.join("\n\n"),
      source: input.method,
      confidence: bucket.confidence,
      extractionBasis: bucket.basis,
      order: index + 2,
      warning: bucket.confidence === "Low" ? "Unstructured fallback classification is uncertain. Author review required." : undefined
    }));
  });

  return sections.length > 0 ? sections : [
    section({
      projectId: input.projectId,
      originalHeading: "Unstructured manuscript text",
      name: "Unstructured manuscript text",
      normalizedSectionType: "Custom Section",
      text,
      source: input.method,
      confidence: "Low",
      extractionBasis: "No headings or reliable deterministic section cues were detected.",
      order: 1,
      warning: "Only one custom section was detected. Add headings or split manually before saving."
    })
  ];
}

function findSectionHeadings(lines: string[]): HeadingMatch[] {
  const matches: HeadingMatch[] = [];
  lines.forEach((line, lineIndex) => {
    const original = line.trim();
    if (!original) return;
    const cleaned = cleanHeading(original);
    if (!cleaned || cleaned.length > 120) return;

    const known = matchKnownHeading(cleaned);
    if (known) {
      matches.push({
        lineIndex,
        originalHeading: original,
        normalizedSectionType: known.canonical,
        displayName: cleaned,
        confidence: known.confidence,
        extractionBasis: known.basis
      });
      return;
    }

    if (looksLikeCustomHeading(original, cleaned, lineIndex)) {
      matches.push({
        lineIndex,
        originalHeading: original,
        normalizedSectionType: "Custom Section",
        displayName: cleaned,
        confidence: "Low",
        extractionBasis: "Short heading-like line did not match a known article-type section family; original heading preserved."
      });
    }
  });
  return removeDuplicateAdjacentHeadings(matches);
}

function matchKnownHeading(cleaned: string) {
  const normalized = normalizeHeading(cleaned);
  for (const item of sectionAliases) {
    if (item.patterns.some((pattern) => pattern.test(normalized))) {
      return { canonical: item.canonical, confidence: "High" as const, basis: `Heading matched ${item.family} section family.` };
    }
  }
  return undefined;
}

function maybeAddTitle(input: ParseInput, lines: string[], headings: HeadingMatch[], detected: DetectedManuscriptSection[]) {
  if (detected.some((item) => item.normalizedSectionType === "Title")) return detected;
  const firstHeadingLine = headings[0]?.lineIndex ?? lines.length;
  const title = detectTitleFromLines(lines.slice(0, firstHeadingLine));
  if (!title) return detected;
  return [
    section({
      projectId: input.projectId,
      originalHeading: "Possible title",
      name: "Title",
      normalizedSectionType: "Title",
      text: title,
      source: input.method,
      confidence: "Medium",
      extractionBasis: "First short non-heading line before manuscript sections was treated as a possible title.",
      order: 0,
      warning: "Title detection is heuristic and needs author confirmation."
    }),
    ...detected
  ];
}

function expectedMissing(input: ParseInput, detected: DetectedManuscriptSection[]): DetectedManuscriptSection[] {
  const context = `${input.articleType ?? ""} ${input.researchField ?? ""}`;
  const expected = expectedSectionsByArticleType.find((item) => item.test.test(context))?.sections ?? [];
  const present = new Set(detected.map((item) => normalizeHeading(item.normalizedSectionType)));
  return expected
    .filter((name) => !present.has(normalizeHeading(name)))
    .map((name, index) => section({
      projectId: input.projectId,
      originalHeading: "",
      name,
      normalizedSectionType: name,
      text: "",
      source: input.method,
      confidence: "Low",
      extractionBasis: `Expected from selected article type or field context: ${context.trim() || "generic research"}. Missing section was flagged only; no text was generated.`,
      order: detected.length + index + 1,
      status: "Missing / Needs Author Review",
      warning: "Missing expected section. ScholaSeal did not generate text for it."
    }));
}

function detectRawReferenceBlock(projectId: string, sections: DetectedManuscriptSection[], text: string): RawReferenceBlock | undefined {
  const reference = sections.find((item) => ["References", "Bibliography", "Works Cited"].some((name) => normalizeHeading(item.normalizedSectionType) === normalizeHeading(name)));
  const rawText = reference?.text ?? detectTrailingReferenceBlock(text);
  if (!rawText?.trim()) return undefined;
  return {
    id: crypto.randomUUID(),
    projectId,
    rawText,
    parserStatus: "Detected",
    citationPatterns: detectReferencePatterns(rawText),
    createdAt: new Date().toISOString()
  };
}

function detectCitationMetadata(text: string) {
  const patterns = [
    /\([A-Z][A-Za-z'.-]+(?:\s+et al\.)?,\s*(?:19|20)\d{2}[a-z]?\)/g,
    /[A-Z][A-Za-z'.-]+\s+et al\.\s+\((?:19|20)\d{2}[a-z]?\)/g,
    /\[(?:\d+|\d+\s*[-–]\s*\d+)(?:,\s*\d+)*\]/g
  ];
  const matches = patterns.flatMap((pattern) => Array.from(text.matchAll(pattern)).map((match) => match[0]));
  return {
    inTextCitationCount: matches.length,
    examples: Array.from(new Set(matches)).slice(0, 8),
    status: "Needs verification" as const
  };
}

function detectReferencePatterns(text: string) {
  const patterns: string[] = [];
  if (/\bdoi\s*:?\s*10\.\d{4,9}\//i.test(text) || /\b10\.\d{4,9}\//i.test(text)) patterns.push("DOI pattern");
  if (/^\s*\[\d+\]/m.test(text) || /^\s*\d+\.\s+/m.test(text)) patterns.push("Numbered references");
  if (/[A-Z][A-Za-z'.-]+,\s+[A-Z].*?\((?:19|20)\d{2}\)/.test(text) || /[A-Z][A-Za-z'.-]+.*?(?:19|20)\d{2}/.test(text)) patterns.push("Author-year reference pattern");
  return patterns;
}

function classifyParagraph(paragraph: string) {
  const value = paragraph.toLowerCase();
  if (paragraph.length < 120 && /^(abstract|summary)\b/i.test(paragraph)) return cue("Abstract", "Paragraph begins with abstract/summary cue.", "Medium");
  if (/doi|references|bibliography|^\s*\[\d+\]|^\s*\d+\.\s+[A-Z]/im.test(paragraph)) return cue("References", "Reference-list pattern detected.", "Medium");
  if (/funding|conflict of interest|competing interests|data availability|ethics approval|author contributions|ai-use|supplementary/i.test(paragraph)) return cue("Declarations", "Declaration or end-matter wording detected.", "Medium");
  if (/in conclusion|overall|this paper has|this study has|to conclude|in summary/.test(value)) return cue("Conclusion", "Closing summary wording detected.", "Medium");
  if (/method|methodology|sample|dataset|data source|software|version|protocol|procedure|parameter|statistical|regression|model|participant|experiment/.test(value)) return cue("Methods", "Procedural, data, software, model, or sample wording detected.", "Medium");
  if (/result|finding|observed|showed|table|figure|increase|decrease|significant|performance|evaluation/.test(value)) return cue("Results", "Finding/result cue words detected.", "Medium");
  if (/suggest|imply|implication|interpret|discussion|therefore|may indicate|limitation|future research|recommend/.test(value)) return cue("Discussion", "Interpretation, implication, limitation, or recommendation wording detected.", "Low");
  if (paragraph.length < 1200) return cue("Abstract", "Compact early paragraph treated as a possible abstract in unstructured text.", "Low");
  return cue("Introduction", "Background-style fallback for unstructured citation or context-heavy prose.", "Low");
}

function cue(name: string, basis: string, confidence: "High" | "Medium" | "Low") {
  return { name, basis, confidence };
}

function section(input: {
  projectId: string;
  originalHeading: string;
  name: string;
  normalizedSectionType: string;
  text: string;
  source: ManuscriptIntakeMethod;
  confidence: "High" | "Medium" | "Low";
  extractionBasis: string;
  order: number;
  status?: DetectedManuscriptSection["status"];
  warning?: string;
  startLine?: number;
  endLine?: number;
}): DetectedManuscriptSection {
  return {
    id: crypto.randomUUID(),
    projectId: input.projectId,
    originalName: input.originalHeading || input.name,
    originalHeading: input.originalHeading || input.name,
    name: input.name,
    normalizedSectionType: input.normalizedSectionType,
    text: input.text,
    status: input.status ?? "Pending Review",
    authorReviewStatus: "Needs Review",
    confidence: input.confidence,
    source: input.source,
    extractionBasis: input.extractionBasis,
    warning: input.warning,
    order: input.order,
    startLine: input.startLine,
    endLine: input.endLine,
    notes: "Extracted sections require author review."
  };
}

function alias(canonical: string, family: string, values: string[]): SectionAlias {
  return {
    canonical,
    family,
    patterns: values.map((value) => new RegExp(`^${value}$`, "i"))
  };
}

function cleanHeading(value: string) {
  return value
    .trim()
    .replace(/^#{1,6}\s*/, "")
    .replace(/^\s*(?:section|chapter)\s+\d+[:.\s-]*/i, "")
    .replace(/^\s*\d+(?:\.\d+)*\.?\s+/, "")
    .replace(/:$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function looksLikeCustomHeading(original: string, cleaned: string, lineIndex: number) {
  if (lineIndex === 0) return false;
  if (cleaned.length < 3 || cleaned.length > 90) return false;
  if (/[.!?]$/.test(cleaned)) return false;
  if (cleaned.split(/\s+/).length > 9) return false;
  return original === original.toUpperCase() || /^[A-Z][A-Za-z0-9/&(), -]+$/.test(cleaned) || /:$/.test(original) || /^\d+(?:\.\d+)*\.?\s+/.test(original.trim());
}

function removeDuplicateAdjacentHeadings(matches: HeadingMatch[]) {
  return matches.filter((match, index) => index === 0 || match.lineIndex !== matches[index - 1].lineIndex);
}

function detectTitleFromLines(lines: string[]) {
  return lines.map((line) => line.trim()).find((line) => {
    if (!line || line.length > 180 || line.length < 8) return false;
    const cleaned = cleanHeading(line);
    return !matchKnownHeading(cleaned) && !/[.!?]$/.test(line);
  })?.replace(/^title\s*:\s*/i, "").trim();
}

function detectTrailingReferenceBlock(text: string) {
  const match = text.match(/(?:^|\n)\s*(references|bibliography|works cited)\s*\n([\s\S]+)$/i);
  return match?.[2]?.trim();
}

function splitParagraphs(text: string) {
  return normalizeManuscriptText(text)
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function summarizeConfidence(sections: DetectedManuscriptSection[]) {
  return sections.reduce((summary, sectionItem) => {
    summary[sectionItem.confidence] += 1;
    return summary;
  }, emptyConfidenceSummary());
}

function emptyConfidenceSummary() {
  return { High: 0, Medium: 0, Low: 0 };
}

function emptyCitationMetadata() {
  return { inTextCitationCount: 0, examples: [], status: "Needs verification" as const };
}

function normalizeHeading(text: string) {
  return text.trim().replace(/^#{1,6}\s*/, "").replace(/:$/, "").replace(/\s+/g, " ").toLowerCase();
}

function normalizeManuscriptText(text: string) {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
}
