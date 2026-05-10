import { describe, expect, it } from "vitest";
import type { SourceDocument } from "@/modules/core/types";
import { MvpTextExtractionService, chunkPlainText, docxNotConfiguredMessage, inferSourceType, isUnsupportedUpload, unsupportedFileMessage } from "./ingestion";

const source: SourceDocument = {
  id: "source-1",
  projectId: "project-1",
  title: "Uploaded notes",
  authors: "",
  year: "",
  doi: "",
  url: "",
  venue: "",
  sourceType: "Notes",
  verificationStatus: "Needs Review",
  authorVerified: false,
  notes: "",
  ingestionStatus: "Registered",
  chunkCount: 0,
  createdAt: "2026-05-09T00:00:00.000Z",
  updatedAt: "2026-05-09T00:00:00.000Z"
};

describe("ingestion foundation", () => {
  it("chunks text while preserving source id and section heading", () => {
    const methodsText = "The monitoring workflow is described here with author supplied observations and procedural details. ".repeat(8);
    const resultsText = "Observed values remain author supplied and are not interpreted by the ingestion pipeline. ".repeat(8);
    const chunks = chunkPlainText({
      sourceDocument: source,
      text: `# Methods\n\n${methodsText}\n\n# Results\n\n${resultsText}`,
      chunkSize: 300,
      overlap: 20
    });

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].sourceDocumentId).toBe("source-1");
    expect(chunks.some((chunk) => chunk.sectionHeading === "Methods")).toBe(true);
    expect(chunks.every((chunk) => chunk.embeddingStatus === "Not started")).toBe(true);
  });

  it("extracts CSV rows as text without inferring conclusions", async () => {
    const result = await new MvpTextExtractionService().extractText({
      sourceDocument: { ...source, sourceType: "Dataset", fileName: "data.csv", fileMimeType: "text/csv" },
      rawText: "sample,depth\nA,100\nB,120"
    });

    expect(result.status).toBe("completed");
    expect(result.data?.text).toContain("Headers: sample | depth");
    expect(result.data?.metadata.note).toContain("no scientific conclusions inferred");
  });

  it("does not fake PDF extraction", async () => {
    const file = new File(["%PDF"], "paper.pdf", { type: "application/pdf" });
    const result = await new MvpTextExtractionService().extractText({
      sourceDocument: { ...source, sourceType: "PDF" },
      file
    });

    expect(result.status).toBe("not_configured");
    expect(result.data?.text).toBe("");
    expect(result.message).toContain("will not fake PDF text extraction");
  });

  it("does not attempt DOCX extraction", async () => {
    const file = new File(["PK"], "draft.docx", { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    const result = await new MvpTextExtractionService().extractText({
      sourceDocument: { ...source, sourceType: "Manual" },
      file
    });

    expect(result.status).toBe("not_configured");
    expect(result.data?.text).toBe("");
    expect(result.data?.extractionKind).toBe("docx_not_configured");
    expect(result.message).toBe(docxNotConfiguredMessage);
  });

  it("rejects unsupported upload types before text extraction", async () => {
    const file = new File(["binary"], "archive.zip", { type: "application/zip" });
    const result = await new MvpTextExtractionService().extractText({
      sourceDocument: { ...source, sourceType: "Manual" },
      file
    });

    expect(isUnsupportedUpload(file.name, file.type)).toBe(true);
    expect(result.status).toBe("not_configured");
    expect(result.message).toBe(unsupportedFileMessage);
  });

  it("infers supported source types from file metadata", () => {
    expect(inferSourceType("paper.pdf", "application/pdf")).toBe("PDF");
    expect(inferSourceType("rows.csv", "text/csv")).toBe("Dataset");
    expect(inferSourceType("notes.md", "text/markdown")).toBe("Notes");
  });
});
