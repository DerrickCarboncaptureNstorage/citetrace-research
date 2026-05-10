import { describe, expect, it } from "vitest";
import { createNotConfiguredIntakeResult, manuscriptExtractionNotConfiguredMessage, parseManuscriptText } from "./intake";

function parse(text: string, articleType = "Research article", researchField = "Generic Academic Research") {
  return parseManuscriptText({
    projectId: "project-1",
    text,
    method: "Paste",
    format: "Pasted text",
    articleType,
    researchField
  });
}

const headed = (headings: string[]) => `A careful manuscript title

${headings.map((heading, index) => `${heading}

Author supplied text for ${heading}. Smith et al. (2024) is cited only as metadata ${index === headings.length - 1 ? "\n\nReferences\n\nSmith, A. (2024). Example article. doi:10.1234/example" : ""}`).join("\n\n")}`;

describe("smart manuscript intake", () => {
  it("detects clean IMRAD manuscript headings and raw references", () => {
    const result = parse(headed(["Abstract", "1. Introduction", "2. Methods", "3. Results", "4. Discussion", "Conclusion"]));

    expect(result.status).toBe("Extracted");
    expect(result.detectedSections.map((section) => section.normalizedSectionType)).toEqual(expect.arrayContaining(["Title", "Abstract", "Introduction", "Methods", "Results", "Discussion", "References"]));
    expect(result.rawReferenceBlock?.rawText).toContain("doi:10.1234/example");
    expect(result.citationMetadata?.inTextCitationCount).toBeGreaterThan(0);
  });

  it.each([
    ["Review article", ["Introduction", "Review Scope", "Literature Search", "Thematic Synthesis", "Research Gaps", "Future Directions", "References"], "Review Scope"],
    ["Systematic review", ["Protocol", "Search Strategy", "Eligibility Criteria", "Screening and Selection", "Data Extraction", "Risk of Bias", "Synthesis", "References"], "Risk of Bias"],
    ["Narrative review", ["Introduction", "Background", "Main Themes", "Thematic Discussion", "Research Gaps", "Future Directions", "References"], "Thematic Discussion"],
    ["Theoretical / conceptual paper", ["Introduction", "Theoretical Framework", "Conceptual Framework", "Theory Development", "Implications", "References"], "Theoretical Framework"],
    ["Case study", ["Background", "Study Context", "Case Description", "Lessons Learned", "References"], "Case Description"],
    ["Technical note", ["Problem Statement", "System Design", "Experimental Setup", "Model Description", "Validation", "Performance Evaluation", "References"], "Performance Evaluation"],
    ["Humanities / social science paper", ["Introduction", "Context", "Argument", "Analysis", "Interpretation", "References"], "Argument"]
  ])("supports %s structures", (articleType, headings, expected) => {
    const result = parse(headed(headings), articleType);
    expect(result.detectedSections.map((section) => section.normalizedSectionType)).toContain(expected);
    expect(result.detectedSections.every((section) => section.authorReviewStatus === "Needs Review")).toBe(true);
  });

  it("detects numbered, decimal, uppercase, and combined headings", () => {
    const result = parse(`Engineering manuscript

1. INTRODUCTION

Opening context.

2.1 Data and Methods

Dataset and method details.

3 Results and Discussion

Findings and interpretation.

REFERENCES

[1] Example reference.`);

    expect(result.detectedSections.map((section) => section.normalizedSectionType)).toEqual(expect.arrayContaining(["Introduction", "Data and Methods", "Results and Discussion", "References"]));
  });

  it("preserves custom non-standard headings as custom sections", () => {
    const result = parse(`Archive-based essay

The Archive Speaks Back

Author supplied interpretive material.

Closing Provocation

Author supplied closing material.`);

    const custom = result.detectedSections.find((section) => section.name === "The Archive Speaks Back");
    expect(custom?.normalizedSectionType).toBe("Custom Section");
    expect(custom?.originalHeading).toBe("The Archive Speaks Back");
    expect(custom?.status).toBe("Pending Review");
  });

  it("uses unstructured fallback cues without inventing sections", () => {
    const result = parse(`A compact title for the paper

This manuscript examines a field problem and summarizes the scope, motivation, and contribution in compact form.

The procedure used a dataset, software version 2.0, model parameters, and a repeatable analysis workflow.

The results showed an increase in measured performance in Table 1.

In conclusion, the manuscript summarizes implications and limitations.`);

    expect(result.detectedSections.map((section) => section.normalizedSectionType)).toEqual(expect.arrayContaining(["Title", "Abstract", "Methods", "Results", "Conclusion"]));
    expect(result.detectedSections.every((section) => section.text.trim().length > 0)).toBe(true);
  });

  it("flags missing expected sections but does not generate their text", () => {
    const result = parse(`Systematic review draft

Search Strategy

The author searched databases.

References

Example reference.`, "Systematic review");

    expect(result.expectedMissingSections?.length).toBeGreaterThan(0);
    expect(result.expectedMissingSections?.every((section) => section.status === "Missing / Needs Author Review" && section.text === "")).toBe(true);
  });

  it("detects citation patterns as metadata only", () => {
    const result = parse(`Citation test

Introduction

Prior work [1-3] and Carbon et al. (2024) are discussed.

References

[1] Author. Title. 2024.`);

    expect(result.citationMetadata?.examples).toEqual(expect.arrayContaining(["Carbon et al. (2024)"]));
    expect(result.citationMetadata?.status).toBe("Needs verification");
  });

  it("returns a non-crashing not-configured result for DOCX/PDF extraction", () => {
    const result = createNotConfiguredIntakeResult("project-1", "DOCX");

    expect(result.status).toBe("Not configured");
    expect(result.detectedSections).toEqual([]);
    expect(result.message).toBe(manuscriptExtractionNotConfiguredMessage);
  });

  it("uses extracted document heading blocks as smart extraction cues", () => {
    const result = parseManuscriptText({
      projectId: "project-1",
      text: "Abstract\n\nAuthor supplied abstract.\n\nMethods\n\nAuthor supplied methods.",
      method: "Upload",
      format: "DOCX",
      articleType: "Research article",
      documentExtraction: {
        fileName: "draft.docx",
        fileType: "DOCX",
        extractionStatus: "Extracted",
        extractionMethod: "docx_xml",
        extractedText: "Abstract\n\nAuthor supplied abstract.\n\nMethods\n\nAuthor supplied methods.",
        extractedBlocks: [
          { index: 0, text: "Abstract", blockType: "heading", headingLevel: 1 },
          { index: 1, text: "Author supplied abstract.", blockType: "paragraph" },
          { index: 2, text: "Methods", blockType: "heading", headingLevel: 1 },
          { index: 3, text: "Author supplied methods.", blockType: "paragraph" }
        ],
        detectedHeadings: [
          { text: "Abstract", level: 1, index: 0 },
          { text: "Methods", level: 1, index: 2 }
        ],
        warnings: [],
        confidence: "Medium"
      }
    });

    expect(result.documentExtraction?.extractionMethod).toBe("docx_xml");
    expect(result.detectedSections.map((section) => section.normalizedSectionType)).toEqual(expect.arrayContaining(["Abstract", "Methods"]));
    expect(result.detectedSections.every((section) => section.authorReviewStatus === "Needs Review")).toBe(true);
  });
});
