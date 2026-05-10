import { inflateRawSync } from "node:zlib";
import type { DocumentExtractionResult, ExtractedDocumentBlock, ManuscriptIntakeFormat } from "@/modules/core/types";

export const noSelectablePdfTextMessage = "No selectable PDF text was detected. Please upload DOCX/TXT/Markdown or paste the manuscript text.";
export const unsupportedDocMessage = "Legacy DOC extraction is not supported. Upload DOCX/TXT/Markdown or paste the manuscript text.";

export async function extractDocumentFile(file: File): Promise<DocumentExtractionResult> {
  const fileName = file.name;
  const fileType = inferDocumentFileType(fileName, file.type);

  try {
    if (fileType === "TXT" || fileType === "Markdown") {
      return extractTextLikeFile(file, fileType);
    }

    if (fileType === "DOCX") {
      return extractDocxFile(file);
    }

    if (fileType === "PDF") {
      return extractPdfFile(file);
    }

    if (fileType === "DOC") {
      return result({
        fileName,
        fileType,
        extractionStatus: "Unsupported",
        extractionMethod: "unsupported",
        extractedText: "",
        extractedBlocks: [],
        warnings: [unsupportedDocMessage],
        confidence: "Low",
        errorMessage: unsupportedDocMessage
      });
    }

    return result({
      fileName,
      fileType: "Unsupported",
      extractionStatus: "Unsupported",
      extractionMethod: "unsupported",
      extractedText: "",
      extractedBlocks: [],
      warnings: ["This file type is not supported for manuscript extraction. Upload DOCX/TXT/Markdown/PDF or paste the manuscript text."],
      confidence: "Low",
      errorMessage: "Unsupported manuscript file type."
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown extraction error";
    return result({
      fileName,
      fileType,
      extractionStatus: "Failed Safely",
      extractionMethod: "failed_safely",
      extractedText: "",
      extractedBlocks: [],
      warnings: [`Document extraction failed safely: ${message}`],
      confidence: "Low",
      errorMessage: message
    });
  }
}

export function inferDocumentFileType(fileName: string, mimeType = ""): ManuscriptIntakeFormat | "DOC" {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (extension === "txt" || mimeType.startsWith("text/plain")) return "TXT";
  if (extension === "md" || extension === "markdown" || mimeType.includes("markdown")) return "Markdown";
  if (extension === "docx" || mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "DOCX";
  if (extension === "doc" || mimeType === "application/msword") return "DOC";
  if (extension === "pdf" || mimeType === "application/pdf") return "PDF";
  return "Unsupported";
}

async function extractTextLikeFile(file: File, fileType: "TXT" | "Markdown"): Promise<DocumentExtractionResult> {
  const rawText = normalizeText(await file.text());
  if (!rawText) {
    return result({
      fileName: file.name,
      fileType,
      extractionStatus: "No Selectable Text",
      extractionMethod: fileType === "Markdown" ? "markdown" : "plain_text",
      extractedText: "",
      extractedBlocks: [],
      warnings: ["No text was detected in this upload."],
      confidence: "Low",
      errorMessage: "No extractable text detected."
    });
  }

  const blocks = blocksFromText(rawText, fileType === "Markdown");
  return result({
    fileName: file.name,
    fileType,
    extractionStatus: "Extracted",
    extractionMethod: fileType === "Markdown" ? "markdown" : "plain_text",
    extractedText: rawText,
    extractedBlocks: blocks,
    warnings: [],
    confidence: "High"
  });
}

async function extractDocxFile(file: File): Promise<DocumentExtractionResult> {
  const entries = readZipEntries(new Uint8Array(await file.arrayBuffer()));
  const documentXml = entries.get("word/document.xml");
  if (!documentXml) {
    return result({
      fileName: file.name,
      fileType: "DOCX",
      extractionStatus: "Failed Safely",
      extractionMethod: "docx_xml",
      extractedText: "",
      extractedBlocks: [],
      warnings: ["DOCX document.xml was not found. The file may be malformed."],
      confidence: "Low",
      errorMessage: "DOCX document.xml not found."
    });
  }

  const xml = new TextDecoder("utf-8").decode(documentXml);
  const blocks = parseDocxBlocks(xml);
  const extractedText = normalizeText(blocks.map((block) => block.text).join("\n\n"));

  if (!extractedText) {
    return result({
      fileName: file.name,
      fileType: "DOCX",
      extractionStatus: "No Selectable Text",
      extractionMethod: "docx_xml",
      extractedText: "",
      extractedBlocks: [],
      warnings: ["No DOCX paragraph text was detected."],
      confidence: "Low",
      errorMessage: "No DOCX paragraph text detected."
    });
  }

  return result({
    fileName: file.name,
    fileType: "DOCX",
    extractionStatus: "Extracted",
    extractionMethod: "docx_xml",
    extractedText,
    extractedBlocks: blocks,
    warnings: ["DOCX text extracted from document XML. Word styling is not preserved except heading cues where available."],
    confidence: "Medium"
  });
}

async function extractPdfFile(file: File): Promise<DocumentExtractionResult> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const binary = new TextDecoder("latin1").decode(bytes);
  if (!binary.startsWith("%PDF")) {
    return result({
      fileName: file.name,
      fileType: "PDF",
      extractionStatus: "Failed Safely",
      extractionMethod: "pdf_selectable_text",
      extractedText: "",
      extractedBlocks: [],
      warnings: ["Malformed PDF header. Extraction failed safely."],
      confidence: "Low",
      errorMessage: "Malformed PDF header."
    });
  }

  const text = normalizeText(extractSimplePdfText(binary));
  if (!text || text.length < 8) {
    return result({
      fileName: file.name,
      fileType: "PDF",
      extractionStatus: "No Selectable Text",
      extractionMethod: "pdf_selectable_text",
      extractedText: "",
      extractedBlocks: [],
      warnings: [noSelectablePdfTextMessage, "OCR is not run by ScholaSeal."],
      confidence: "Low",
      errorMessage: noSelectablePdfTextMessage
    });
  }

  return result({
    fileName: file.name,
    fileType: "PDF",
    extractionStatus: "Needs Review",
    extractionMethod: "pdf_selectable_text",
    extractedText: text,
    extractedBlocks: blocksFromText(text, false),
    warnings: ["PDF selectable text was extracted with a conservative build-safe parser. Check reading order before saving sections."],
    confidence: "Low"
  });
}

function parseDocxBlocks(xml: string): ExtractedDocumentBlock[] {
  const blocks: ExtractedDocumentBlock[] = [];
  const paragraphMatches = xml.matchAll(/<w:p[\s\S]*?<\/w:p>/g);
  for (const match of paragraphMatches) {
    const paragraphXml = match[0];
    const text = normalizeText(Array.from(paragraphXml.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)).map((item) => decodeXml(item[1])).join(""));
    if (!text) continue;
    const style = paragraphXml.match(/<w:pStyle[^>]*w:val="([^"]+)"/)?.[1] ?? "";
    const headingLevel = headingLevelFromDocxStyle(style);
    blocks.push({
      index: blocks.length,
      text,
      blockType: headingLevel ? "heading" : "paragraph",
      headingLevel
    });
  }

  const tableMatches = xml.matchAll(/<w:tbl[\s\S]*?<\/w:tbl>/g);
  for (const tableMatch of tableMatches) {
    const text = normalizeText(Array.from(tableMatch[0].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)).map((item) => decodeXml(item[1])).join(" | "));
    if (text) {
      blocks.push({ index: blocks.length, text, blockType: "table" });
    }
  }

  return blocks;
}

function headingLevelFromDocxStyle(style: string) {
  const match = style.match(/heading\s*([1-6])|Heading([1-6])/i);
  if (!match) return undefined;
  return Number(match[1] ?? match[2]);
}

function readZipEntries(bytes: Uint8Array): Map<string, Uint8Array> {
  const entries = new Map<string, Uint8Array>();
  let offset = 0;
  while (offset + 30 < bytes.length) {
    if (readUInt32(bytes, offset) !== 0x04034b50) break;
    const method = readUInt16(bytes, offset + 8);
    const compressedSize = readUInt32(bytes, offset + 18);
    const uncompressedSize = readUInt32(bytes, offset + 22);
    const nameLength = readUInt16(bytes, offset + 26);
    const extraLength = readUInt16(bytes, offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + nameLength + extraLength;
    const name = new TextDecoder("utf-8").decode(bytes.slice(nameStart, nameStart + nameLength));
    const compressed = bytes.slice(dataStart, dataStart + compressedSize);
    if (method === 0) {
      entries.set(name, compressed);
    } else if (method === 8) {
      entries.set(name, new Uint8Array(inflateRawSync(compressed)));
    }
    offset = dataStart + compressedSize;
    if (compressedSize === 0 && uncompressedSize === 0) break;
  }
  return entries;
}

function readUInt16(bytes: Uint8Array, offset: number) {
  return bytes[offset] | (bytes[offset + 1] << 8);
}

function readUInt32(bytes: Uint8Array, offset: number) {
  return (bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)) >>> 0;
}

function extractSimplePdfText(binary: string) {
  const chunks: string[] = [];
  for (const match of binary.matchAll(/\(([^()]*(?:\\.[^()]*)*)\)\s*Tj/g)) {
    chunks.push(decodePdfString(match[1]));
  }
  for (const arrayMatch of binary.matchAll(/\[((?:\s*\([^()]*(?:\\.[^()]*)*\)\s*-?\d*)+)\]\s*TJ/g)) {
    for (const item of arrayMatch[1].matchAll(/\(([^()]*(?:\\.[^()]*)*)\)/g)) {
      chunks.push(decodePdfString(item[1]));
    }
  }
  return chunks.join(" ");
}

function blocksFromText(text: string, markdown: boolean): ExtractedDocumentBlock[] {
  return text.split(/\n{2,}/).map((block, index) => {
    const trimmed = block.trim();
    const heading = markdown ? trimmed.match(/^(#{1,6})\s+(.+)$/) : undefined;
    return {
      index,
      text: heading ? heading[2].trim() : trimmed,
      blockType: heading || looksLikeHeading(trimmed) ? "heading" : "paragraph",
      headingLevel: heading ? heading[1].length : undefined
    };
  }).filter((block) => block.text) as ExtractedDocumentBlock[];
}

function result(input: Omit<DocumentExtractionResult, "detectedHeadings">): DocumentExtractionResult {
  return {
    ...input,
    detectedHeadings: input.extractedBlocks
      .filter((block) => block.blockType === "heading")
      .map((block) => ({ text: block.text, level: block.headingLevel, index: block.index }))
  };
}

function looksLikeHeading(text: string) {
  const trimmed = text.trim();
  if (trimmed.length < 3 || trimmed.length > 100) return false;
  if (/^\d+(\.\d+)*\.?\s+[A-Z]/.test(trimmed)) return true;
  if (/^[A-Z][A-Za-z0-9/&(), -]+:?$/.test(trimmed) && trimmed.split(/\s+/).length <= 9 && !/[.!?]$/.test(trimmed)) return true;
  return false;
}

function decodeXml(value: string) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&apos;/g, "'");
}

function decodePdfString(value: string) {
  return value
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}

function normalizeText(text: string) {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
}
