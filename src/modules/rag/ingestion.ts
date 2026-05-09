import type { DocumentChunk, SourceDocument } from "@/modules/core/types";

export type IngestionResult<T> = {
  status: "not_configured" | "completed" | "failed";
  message: string;
  data: T | null;
};

export type TextExtractionInput = {
  sourceDocument: SourceDocument;
  storagePath?: string;
};

export type MetadataExtractionInput = {
  sourceDocument: SourceDocument;
  rawText?: string;
};

export type ChunkingInput = {
  sourceDocument: SourceDocument;
  text: string;
  targetTokens?: number;
};

export interface TextExtractionService {
  extractText(input: TextExtractionInput): Promise<IngestionResult<{ text: string; pageCount?: number }>>;
}

export interface MetadataExtractionService {
  extractMetadata(input: MetadataExtractionInput): Promise<IngestionResult<Partial<SourceDocument>>>;
}

export interface ChunkingService {
  chunkText(input: ChunkingInput): Promise<IngestionResult<DocumentChunk[]>>;
}

const notConfiguredMessage = "Not implemented in MVP. RAG ingestion is not configured yet.";

export class MvpTextExtractionService implements TextExtractionService {
  async extractText(input: TextExtractionInput): Promise<IngestionResult<{ text: string; pageCount?: number }>> {
    void input;
    return { status: "not_configured", message: notConfiguredMessage, data: null };
  }
}

export class MvpMetadataExtractionService implements MetadataExtractionService {
  async extractMetadata(input: MetadataExtractionInput): Promise<IngestionResult<Partial<SourceDocument>>> {
    void input;
    return { status: "not_configured", message: notConfiguredMessage, data: null };
  }
}

export class MvpChunkingService implements ChunkingService {
  async chunkText(input: ChunkingInput): Promise<IngestionResult<DocumentChunk[]>> {
    void input;
    return { status: "not_configured", message: notConfiguredMessage, data: null };
  }
}
