import { describe, expect, it } from "vitest";
import { createNotConfiguredIntakeResult, manuscriptExtractionNotConfiguredMessage, parseManuscriptText } from "./intake";

const manuscriptText = `
Mineral trapping considerations for basalt-hosted CO₂ storage

Abstract

This manuscript summary is supplied by the author for section extraction only.

Keywords

carbon storage; basalt; mineral trapping

1. Introduction

The introduction text is supplied by the author and requires review.

Methods

The methods text describes workflow details without inference.

Results

The results text is present but not interpreted by ScholaSeal.

References

Author A. Example reference title. Journal name. 2025.
`;

describe("manuscript intake", () => {
  it("detects common manuscript sections from pasted text", () => {
    const result = parseManuscriptText({
      projectId: "project-1",
      text: manuscriptText,
      method: "Paste",
      format: "Pasted text"
    });

    expect(result.status).toBe("Extracted");
    expect(result.detectedSections.map((section) => section.name)).toContain("Title");
    expect(result.detectedSections.map((section) => section.name)).toContain("Abstract");
    expect(result.detectedSections.map((section) => section.name)).toContain("Introduction");
    expect(result.detectedSections.map((section) => section.name)).toContain("Methods");
    expect(result.rawReferenceBlock?.rawText).toContain("Example reference title");
  });

  it("marks extracted sections as needing author review by default", () => {
    const result = parseManuscriptText({
      projectId: "project-1",
      text: manuscriptText,
      method: "Paste",
      format: "Pasted text"
    });

    expect(result.detectedSections.length).toBeGreaterThan(0);
    expect(result.detectedSections.every((section) => section.authorReviewStatus === "Needs Review")).toBe(true);
    expect(result.detectedSections.every((section) => section.status === "Pending Review")).toBe(true);
  });

  it("returns a non-crashing not-configured result for DOCX/PDF extraction", () => {
    const result = createNotConfiguredIntakeResult("project-1", "DOCX");

    expect(result.status).toBe("Not configured");
    expect(result.detectedSections).toEqual([]);
    expect(result.message).toBe(manuscriptExtractionNotConfiguredMessage);
  });
});
