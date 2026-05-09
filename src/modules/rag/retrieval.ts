import type { DocumentChunk, RagRun } from "@/modules/core/types";

export type RetrievalResult<T> = {
  status: "not_configured" | "completed" | "failed";
  message: string;
  data: T | null;
};

export type EmbeddingInput = {
  projectId: string;
  sourceDocumentId?: string;
  text: string;
};

export type VectorSearchInput = {
  projectId: string;
  query: string;
  limit?: number;
};

export type HybridSearchInput = VectorSearchInput & {
  keywordWeight?: number;
  vectorWeight?: number;
};

export type ContextPacketInput = {
  projectId: string;
  query: string;
  chunks: DocumentChunk[];
};

export type ContextPacket = {
  query: string;
  chunks: DocumentChunk[];
  warnings: string[];
};

export interface EmbeddingService {
  embed(input: EmbeddingInput): Promise<RetrievalResult<number[]>>;
}

export interface VectorSearchService {
  search(input: VectorSearchInput): Promise<RetrievalResult<DocumentChunk[]>>;
}

export interface HybridSearchService {
  search(input: HybridSearchInput): Promise<RetrievalResult<DocumentChunk[]>>;
}

export interface ContextPacketService {
  buildContextPacket(input: ContextPacketInput): Promise<RetrievalResult<ContextPacket>>;
}

export interface RagRunRecorder {
  record(run: Omit<RagRun, "id" | "createdAt" | "updatedAt">): Promise<RetrievalResult<RagRun>>;
}

const notConfiguredMessage = "Not implemented in MVP. Requires embeddings/vector search/RAG integration.";

export class MvpEmbeddingService implements EmbeddingService {
  async embed(input: EmbeddingInput): Promise<RetrievalResult<number[]>> {
    void input;
    return { status: "not_configured", message: notConfiguredMessage, data: null };
  }
}

export class MvpVectorSearchService implements VectorSearchService {
  async search(input: VectorSearchInput): Promise<RetrievalResult<DocumentChunk[]>> {
    void input;
    return { status: "not_configured", message: notConfiguredMessage, data: null };
  }
}

export class MvpHybridSearchService implements HybridSearchService {
  async search(input: HybridSearchInput): Promise<RetrievalResult<DocumentChunk[]>> {
    void input;
    return { status: "not_configured", message: notConfiguredMessage, data: null };
  }
}

export class MvpContextPacketService implements ContextPacketService {
  async buildContextPacket(input: ContextPacketInput): Promise<RetrievalResult<ContextPacket>> {
    void input;
    return { status: "not_configured", message: notConfiguredMessage, data: null };
  }
}
