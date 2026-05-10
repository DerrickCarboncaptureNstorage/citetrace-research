import type { DocumentChunk, SourceDocument, SourceType } from "@/modules/core/types";

export type IngestionResult<T> = {
  status: "not_configured" | "completed" | "failed";
  message: string;
  data: T | null;
};

export type ExtractedText = {
  text: string;
  pageCount?: number;
  extractionKind: "plain_text" | "csv" | "markdown" | "pdf_not_configured" | "docx_not_configured" | "unsupported_not_configured";
  metadata: Record<string, unknown>;
};

export type TextExtractionInput = {
  sourceDocument: SourceDocument;
  storagePath?: string;
  file?: File;
  rawText?: string;
};

export type MetadataExtractionInput = {
  sourceDocument: SourceDocument;
  rawText?: string;
};

export type ChunkingInput = {
  sourceDocument: SourceDocument;
  text: string;
  chunkSize?: number;
  overlap?: number;
};

export interface TextExtractionService {
  extractText(input: TextExtractionInput): Promise<IngestionResult<ExtractedText>>;
}

export interface MetadataExtractionService {
  extractMetadata(input: MetadataExtractionInput): Promise<IngestionResult<Partial<SourceDocument>>>;
}

export interface ChunkingService {
  chunkText(input: ChunkingInput): Promise<IngestionResult<DocumentChunk[]>>;
}

const pdfNotConfiguredMessage = "PDF extraction not configured yet. The file can be registered and uploaded, but ScholaSeal will not fake PDF text extraction.";
export const docxNotConfiguredMessage = "DOCX extraction is not configured yet. Upload TXT, CSV, Markdown, or PDF metadata for now.";
export const unsupportedFileMessage = "This file type is not supported by the MVP ingestion pipeline. Upload TXT, CSV, Markdown, or PDF metadata for now.";

export class MvpTextExtractionService implements TextExtractionService {
  async extractText(input: TextExtractionInput): Promise<IngestionResult<ExtractedText>> {
    const sourceType = input.sourceDocument.sourceType;
    const fileName = input.file?.name ?? input.sourceDocument.fileName ?? input.sourceDocument.title;
    const mimeType = input.file?.type ?? input.sourceDocument.fileMimeType ?? "";
    const extension = fileName.split(".").pop()?.toLowerCase() ?? "";

    if (sourceType === "PDF" || mimeType === "application/pdf" || extension === "pdf") {
      return {
        status: "not_configured",
        message: pdfNotConfiguredMessage,
        data: {
          text: "",
          extractionKind: "pdf_not_configured",
          metadata: { fileName, mimeType }
        }
      };
    }

    if (isDocxFile(fileName, mimeType)) {
      return {
        status: "not_configured",
        message: docxNotConfiguredMessage,
        data: {
          text: "",
          extractionKind: "docx_not_configured",
          metadata: { fileName, mimeType }
        }
      };
    }

    if (!isSupportedTextLikeFile(sourceType, extension, mimeType)) {
      return {
        status: "not_configured",
        message: unsupportedFileMessage,
        data: {
          text: "",
          extractionKind: "unsupported_not_configured",
          metadata: { fileName, mimeType }
        }
      };
    }

    const rawText = input.rawText ?? (input.file ? await readUploadedFileText(input.file) : "");
    if (!rawText.trim()) {
      return { status: "failed", message: "No extractable text was found in this uploaded source.", data: null };
    }

    if (sourceType === "Dataset" || mimeType.includes("csv") || extension === "csv") {
      return {
        status: "completed",
        message: "CSV rows and headers extracted as plain text. No scientific conclusions were inferred.",
        data: extractCsvText(rawText, fileName)
      };
    }

    const isMarkdown = sourceType === "Notes" || extension === "md" || extension === "markdown" || mimeType.includes("markdown");

    return {
      status: "completed",
      message: isMarkdown ? "Markdown/notes text extracted." : "Plain text extracted.",
      data: {
        text: normalizeText(rawText),
        pageCount: countPages(rawText),
        extractionKind: isMarkdown ? "markdown" : "plain_text",
        metadata: { fileName, mimeType }
      }
    };
  }
}

export class MvpMetadataExtractionService implements MetadataExtractionService {
  async extractMetadata(input: MetadataExtractionInput): Promise<IngestionResult<Partial<SourceDocument>>> {
    const title = input.sourceDocument.title.trim() || input.sourceDocument.fileName?.replace(/\.[^.]+$/, "") || "";
    return {
      status: "completed",
      message: "Basic file metadata extracted. Bibliographic metadata still requires author verification.",
      data: {
        title,
        verificationStatus: input.sourceDocument.verificationStatus === "Verified" ? "Verified" : "Needs Review"
      }
    };
  }
}

export class MvpChunkingService implements ChunkingService {
  async chunkText(input: ChunkingInput): Promise<IngestionResult<DocumentChunk[]>> {
    const chunks = chunkPlainText(input);
    if (chunks.length === 0) {
      return { status: "failed", message: "No chunks were produced from the extracted text.", data: null };
    }

    return { status: "completed", message: `${chunks.length} chunks created from extracted text.`, data: chunks };
  }
}

export function inferSourceType(fileName: string, mimeType = ""): SourceType {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (extension === "pdf" || mimeType === "application/pdf") return "PDF";
  if (extension === "csv" || mimeType.includes("csv")) return "Dataset";
  if (extension === "md" || extension === "markdown" || mimeType.includes("markdown")) return "Notes";
  if (extension === "txt" || mimeType.startsWith("text/")) return "Notes";
  return "Manual";
}

export function isDocxFile(fileName: string, mimeType = "") {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  return extension === "docx" || mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
}

export function isUnsupportedUpload(fileName: string, mimeType = "") {
  const sourceType = inferSourceType(fileName, mimeType);
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (sourceType === "PDF" || sourceType === "Dataset" || sourceType === "Notes") return false;
  return !isSupportedTextLikeFile(sourceType, extension, mimeType);
}

function isSupportedTextLikeFile(sourceType: SourceType, extension: string, mimeType: string) {
  if (sourceType === "Dataset" || sourceType === "Notes") return true;
  if (["txt", "csv", "md", "markdown"].includes(extension)) return true;
  if (mimeType.startsWith("text/") || mimeType.includes("csv") || mimeType.includes("markdown")) return true;
  return false;
}

export function chunkPlainText(input: ChunkingInput): DocumentChunk[] {
  const chunkSize = clampNumber(input.chunkSize ?? 1200, 300, 4000);
  const overlap = clampNumber(input.overlap ?? 120, 0, Math.floor(chunkSize / 2));
  const pages = normalizeText(input.text).split(/\f+/);
  const chunks: DocumentChunk[] = [];
  const now = new Date().toISOString();

  pages.forEach((pageText, pageIndex) => {
    let sectionHeading: string | undefined;
    let buffer = "";

    const pushChunk = (content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      chunks.push({
        id: crypto.randomUUID(),
        sourceDocumentId: input.sourceDocument.id,
        projectId: input.sourceDocument.projectId ?? "",
        userId: input.sourceDocument.userId,
        chunkIndex: chunks.length,
        content: trimmed,
        pageNumber: pages.length > 1 ? pageIndex + 1 : undefined,
        sectionHeading,
        tokenCount: estimateTokenCount(trimmed),
        embeddingStatus: "Not started",
        metadata: {
          section_heading: sectionHeading ?? null,
          chunk_size: chunkSize,
          overlap,
          source_ingestion_status: "Chunked"
        },
        createdAt: now
      });
    };

    const flush = () => {
      let content = buffer.trim();
      if (!content) return;
      while (content.length > chunkSize) {
        pushChunk(content.slice(0, chunkSize));
        content = overlap > 0 ? content.slice(chunkSize - overlap) : content.slice(chunkSize);
      }
      pushChunk(content);
      buffer = overlap > 0 ? content.slice(-overlap) : "";
    };

    for (const paragraph of splitTextBlocks(pageText)) {
      if (looksLikeHeading(paragraph)) {
        sectionHeading = paragraph.replace(/^#{1,6}\s*/, "").trim();
      }

      const candidate = buffer ? `${buffer}\n\n${paragraph}` : paragraph;
      if (candidate.length > chunkSize && buffer.trim()) {
        flush();
        buffer = paragraph;
      } else {
        buffer = candidate;
      }

      if (buffer.length > chunkSize * 2) flush();
    }

    flush();
  });

  return chunks;
}

function extractCsvText(rawText: string, fileName: string): ExtractedText {
  const lines = rawText.split(/\r?\n/).filter((line) => line.trim()).slice(0, 500);
  const headers = parseCsvLine(lines[0] ?? "");
  const rows = lines.slice(1).map(parseCsvLine);
  const renderedRows = rows.map((row, rowIndex) => {
    const cells = row.map((cell, cellIndex) => {
      const label = headers[cellIndex] || `Column ${cellIndex + 1}`;
      return `${label}: ${cell}`;
    });
    return `Row ${rowIndex + 1}: ${cells.join(" | ")}`;
  });

  return {
    text: normalizeText([
      `CSV file: ${fileName}`,
      headers.length > 0 ? `Headers: ${headers.join(" | ")}` : "",
      ...renderedRows
    ].filter(Boolean).join("\n")),
    extractionKind: "csv",
    metadata: {
      fileName,
      headerCount: headers.length,
      rowCount: rows.length,
      note: "Rows rendered as text only; no scientific conclusions inferred."
    }
  };
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    const next = line[index + 1];
    if (character === "\"" && quoted && next === "\"") {
      current += "\"";
      index += 1;
    } else if (character === "\"") {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += character;
    }
  }

  cells.push(current.trim());
  return cells;
}

function splitTextBlocks(text: string) {
  return text
    .split(/\n{2,}|(?<=\.)\s+(?=[A-Z0-9])/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function looksLikeHeading(text: string) {
  const trimmed = text.trim();
  if (trimmed.length < 3 || trimmed.length > 120) return false;
  if (/^#{1,6}\s+\S/.test(trimmed)) return true;
  if (/^\d+(\.\d+)*\.?\s+[A-Z][\w\s:,-]+$/.test(trimmed)) return true;
  return /^[A-Z0-9][A-Z0-9\s:,\-/()]{6,}$/.test(trimmed) && /[A-Z]/.test(trimmed);
}

function normalizeText(text: string) {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
}

function countPages(text: string) {
  const pages = text.split(/\f+/).length;
  return pages > 1 ? pages : undefined;
}

function estimateTokenCount(text: string) {
  return Math.max(1, Math.ceil(text.split(/\s+/).filter(Boolean).length * 1.3));
}

function clampNumber(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

async function readUploadedFileText(file: File) {
  if (typeof file.text === "function") {
    return file.text();
  }

  const arrayBuffer = await file.arrayBuffer();
  return new TextDecoder("utf-8").decode(arrayBuffer);
}
