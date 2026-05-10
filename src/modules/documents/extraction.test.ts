import { describe, expect, it } from "vitest";
import { extractDocumentFile, noSelectablePdfTextMessage, unsupportedDocMessage } from "./extraction";

describe("document extraction pipeline", () => {
  it("extracts TXT files as plain text blocks", async () => {
    const file = makeFile("Title\n\nAbstract\n\nAuthor supplied text.", "draft.txt", "text/plain");
    const result = await extractDocumentFile(file);

    expect(result.extractionStatus).toBe("Extracted");
    expect(result.extractedText).toContain("Author supplied text");
    expect(result.extractionMethod).toBe("plain_text");
  });

  it("extracts Markdown headings as detected headings", async () => {
    const file = makeFile("# Title\n\n## Methods\n\nAuthor supplied method text.", "draft.md", "text/markdown");
    const result = await extractDocumentFile(file);

    expect(result.extractionStatus).toBe("Extracted");
    expect(result.detectedHeadings.map((heading) => heading.text)).toEqual(["Title", "Methods"]);
    expect(result.extractionMethod).toBe("markdown");
  });

  it("extracts DOCX document XML text and heading cues", async () => {
    const file = makeFile(createStoredDocx(), "draft.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    const result = await extractDocumentFile(file);

    expect(result.extractionStatus).toBe("Extracted");
    expect(result.extractedText).toContain("Author supplied abstract text.");
    expect(result.detectedHeadings.map((heading) => heading.text)).toContain("Abstract");
    expect(result.warnings.join(" ")).toContain("Word styling is not preserved");
  });

  it("fails malformed DOCX safely without crashing", async () => {
    const file = makeFile("not a zip", "bad.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    const result = await extractDocumentFile(file);

    expect(result.extractionStatus).toBe("Failed Safely");
    expect(result.extractedText).toBe("");
    expect(result.errorMessage).toBeTruthy();
  });

  it("keeps legacy DOC unsupported", async () => {
    const file = makeFile("binary", "draft.doc", "application/msword");
    const result = await extractDocumentFile(file);

    expect(result.extractionStatus).toBe("Unsupported");
    expect(result.errorMessage).toBe(unsupportedDocMessage);
  });

  it("detects PDF with no selectable text safely", async () => {
    const file = makeFile("%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF", "scan.pdf", "application/pdf");
    const result = await extractDocumentFile(file);

    expect(result.extractionStatus).toBe("No Selectable Text");
    expect(result.errorMessage).toBe(noSelectablePdfTextMessage);
  });

  it("extracts simple selectable PDF text when present", async () => {
    const file = makeFile("%PDF-1.4\nBT\n(Introduction) Tj\n(Author supplied text) Tj\nET\n%%EOF", "text.pdf", "application/pdf");
    const result = await extractDocumentFile(file);

    expect(result.extractionStatus).toBe("Needs Review");
    expect(result.extractedText).toContain("Introduction");
    expect(result.warnings.join(" ")).toContain("reading order");
  });
});

function makeFile(content: string | Uint8Array, name: string, type: string): File {
  const bytes = typeof content === "string" ? new TextEncoder().encode(content) : content;
  return {
    name,
    type,
    size: bytes.byteLength,
    text: async () => new TextDecoder().decode(bytes),
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  } as File;
}

function createStoredDocx() {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Abstract</w:t></w:r></w:p>
    <w:p><w:r><w:t>Author supplied abstract text.</w:t></w:r></w:p>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Methods</w:t></w:r></w:p>
    <w:p><w:r><w:t>Author supplied methods text.</w:t></w:r></w:p>
  </w:body>
</w:document>`;
  return createStoredZip("word/document.xml", new TextEncoder().encode(xml));
}

function createStoredZip(name: string, content: Uint8Array) {
  const nameBytes = new TextEncoder().encode(name);
  const header = new Uint8Array(30 + nameBytes.length + content.length);
  writeUInt32(header, 0, 0x04034b50);
  writeUInt16(header, 4, 20);
  writeUInt16(header, 8, 0);
  writeUInt32(header, 18, content.length);
  writeUInt32(header, 22, content.length);
  writeUInt16(header, 26, nameBytes.length);
  header.set(nameBytes, 30);
  header.set(content, 30 + nameBytes.length);
  return header;
}

function writeUInt16(bytes: Uint8Array, offset: number, value: number) {
  bytes[offset] = value & 0xff;
  bytes[offset + 1] = (value >> 8) & 0xff;
}

function writeUInt32(bytes: Uint8Array, offset: number, value: number) {
  bytes[offset] = value & 0xff;
  bytes[offset + 1] = (value >> 8) & 0xff;
  bytes[offset + 2] = (value >> 16) & 0xff;
  bytes[offset + 3] = (value >> 24) & 0xff;
}
