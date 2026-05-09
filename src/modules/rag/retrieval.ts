import type { DocumentChunk, RetrievalMatch, SourceDocument, SourceGroundedContextPacket } from "@/modules/core/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getDefaultEmbeddingProvider, type EmbeddingProvider } from "./embeddings";
import { buildContextPacket, deterministicVectorSearch, keywordFallbackSearch } from "./retrieval-utils";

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
  matches: RetrievalMatch[];
};

export interface EmbeddingService {
  embed(input: EmbeddingInput): Promise<RetrievalResult<number[]>>;
}

export interface VectorSearchService {
  search(input: VectorSearchInput): Promise<RetrievalResult<RetrievalMatch[]>>;
}

export interface HybridSearchService {
  search(input: HybridSearchInput): Promise<RetrievalResult<RetrievalMatch[]>>;
}

export interface ContextPacketService {
  buildContextPacket(input: ContextPacketInput): Promise<RetrievalResult<SourceGroundedContextPacket>>;
}

const notConfiguredMessage = "Not implemented in MVP. Requires embeddings/vector search/RAG integration.";

export class MvpEmbeddingService implements EmbeddingService {
  async embed(input: EmbeddingInput): Promise<RetrievalResult<number[]>> {
    void input;
    return { status: "not_configured", message: notConfiguredMessage, data: null };
  }
}

export class SupabaseRetrievalService implements EmbeddingService, VectorSearchService, HybridSearchService, ContextPacketService {
  constructor(private embeddingProvider: EmbeddingProvider = getDefaultEmbeddingProvider()) {}

  async embed(input: EmbeddingInput): Promise<RetrievalResult<number[]>> {
    const result = await this.embeddingProvider.embed({ text: input.text });

    return {
      status: result.status === "completed" ? "completed" : result.status,
      message: result.message,
      data: result.embedding
    };
  }

  async createAndStoreChunkEmbedding(chunk: DocumentChunk): Promise<RetrievalResult<DocumentChunk>> {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { status: "not_configured", message: "Supabase is not configured. Embedding was not stored.", data: null };
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return { status: "not_configured", message: "Sign in required before storing embeddings.", data: null };
    }

    await supabase
      .from("document_chunks")
      .update({ embedding_status: "Pending" })
      .eq("id", chunk.id)
      .eq("user_id", userData.user.id);

    const embeddingResult = await this.embeddingProvider.embed({ text: chunk.content });
    if (!embeddingResult.embedding) {
      await supabase
        .from("document_chunks")
        .update({ embedding_status: "Failed", embedding_model: embeddingResult.model })
        .eq("id", chunk.id)
        .eq("user_id", userData.user.id);
      return { status: embeddingResult.status, message: embeddingResult.message, data: null };
    }

    const { error } = await supabase
      .from("document_chunks")
      .update({
        embedding: `[${embeddingResult.embedding.join(",")}]`,
        embedding_status: "Embedded",
        embedding_model: embeddingResult.model,
        embedding_dimensions: embeddingResult.dimensions
      })
      .eq("id", chunk.id)
      .eq("user_id", userData.user.id);

    if (error) {
      return { status: "failed", message: `Embedding storage failed: ${error.message}`, data: null };
    }

    return {
      status: "completed",
      message: "Chunk embedding stored.",
      data: {
        ...chunk,
        embeddingStatus: "Embedded",
        embeddingModel: embeddingResult.model,
        embeddingDimensions: embeddingResult.dimensions
      }
    };
  }

  async search(input: VectorSearchInput): Promise<RetrievalResult<RetrievalMatch[]>> {
    return this.vectorSearch(input);
  }

  async vectorSearch(input: VectorSearchInput): Promise<RetrievalResult<RetrievalMatch[]>> {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { status: "not_configured", message: "Supabase is not configured. Vector search is unavailable.", data: null };
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return { status: "not_configured", message: "Sign in required before vector search.", data: null };
    }

    const embedding = await this.embeddingProvider.embed({ text: input.query });
    if (!embedding.embedding) {
      return { status: embedding.status, message: embedding.message, data: null };
    }

    const { data, error } = await supabase.rpc("match_document_chunks", {
      query_embedding: `[${embedding.embedding.join(",")}]`,
      match_project_id: input.projectId,
      match_count: input.limit ?? 8
    });

    if (error) {
      return { status: "failed", message: `Vector search failed: ${error.message}`, data: null };
    }

    return {
      status: "completed",
      message: "Vector search completed.",
      data: (data ?? []).map(mapRetrievalRow)
    };
  }

  async keywordSearch(input: VectorSearchInput): Promise<RetrievalResult<RetrievalMatch[]>> {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return { status: "not_configured", message: "Supabase is not configured. Keyword search is unavailable.", data: null };
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return { status: "not_configured", message: "Sign in required before keyword search.", data: null };
    }

    const { data, error } = await supabase.rpc("keyword_document_chunks", {
      keyword_query: input.query,
      match_project_id: input.projectId,
      match_count: input.limit ?? 8
    });

    if (error) {
      return { status: "failed", message: `Keyword search failed: ${error.message}`, data: null };
    }

    return {
      status: "completed",
      message: "Keyword search completed.",
      data: (data ?? []).map(mapRetrievalRow)
    };
  }

  async hybridSearch(input: HybridSearchInput): Promise<RetrievalResult<RetrievalMatch[]>> {
    const [vector, keyword] = await Promise.all([
      this.vectorSearch(input),
      this.keywordSearch(input)
    ]);

    if (!vector.data && !keyword.data) {
      return {
        status: vector.status === "failed" || keyword.status === "failed" ? "failed" : "not_configured",
        message: `${vector.message} ${keyword.message}`,
        data: null
      };
    }

    const matches = mergeHybridMatches(vector.data ?? [], keyword.data ?? [], input.vectorWeight ?? 0.65, input.keywordWeight ?? 0.35);
    return { status: "completed", message: "Hybrid retrieval-ready result created.", data: matches.slice(0, input.limit ?? 8) };
  }

  async buildContextPacket(input: ContextPacketInput): Promise<RetrievalResult<SourceGroundedContextPacket>> {
    return {
      status: "completed",
      message: "Source-grounded context packet created. LLM generation is not enabled.",
      data: buildContextPacket(input.query, input.matches)
    };
  }
}

export class MvpVectorSearchService implements VectorSearchService {
  async search(input: VectorSearchInput): Promise<RetrievalResult<RetrievalMatch[]>> {
    void input;
    return { status: "not_configured", message: notConfiguredMessage, data: null };
  }
}

export class MvpHybridSearchService implements HybridSearchService {
  async search(input: HybridSearchInput): Promise<RetrievalResult<RetrievalMatch[]>> {
    void input;
    return { status: "not_configured", message: notConfiguredMessage, data: null };
  }
}

export class MvpContextPacketService implements ContextPacketService {
  async buildContextPacket(input: ContextPacketInput): Promise<RetrievalResult<SourceGroundedContextPacket>> {
    return {
      status: "completed",
      message: "Context packet assembled from provided matches. LLM generation is not enabled.",
      data: buildContextPacket(input.query, input.matches)
    };
  }
}

export { buildContextPacket, deterministicVectorSearch, keywordFallbackSearch };

function mergeHybridMatches(vectorMatches: RetrievalMatch[], keywordMatches: RetrievalMatch[], vectorWeight: number, keywordWeight: number) {
  const merged = new Map<string, RetrievalMatch>();

  vectorMatches.forEach((match) => {
    merged.set(match.chunk.id, { ...match, score: match.score * vectorWeight, matchType: "hybrid" });
  });

  keywordMatches.forEach((match) => {
    const existing = merged.get(match.chunk.id);
    merged.set(match.chunk.id, {
      ...match,
      score: (existing?.score ?? 0) + match.score * keywordWeight,
      matchType: "hybrid"
    });
  });

  return Array.from(merged.values()).sort((left, right) => right.score - left.score);
}

function mapRetrievalRow(row: {
  chunk_id: string;
  source_document_id: string;
  project_id: string;
  user_id?: string;
  chunk_index: number;
  content: string;
  page_number?: number | null;
  section_heading?: string | null;
  token_count?: number | null;
  embedding_status?: string | null;
  embedding_model?: string | null;
  embedding_dimensions?: number | null;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  source_title: string;
  source_authors: string;
  source_year?: string | null;
  source_doi?: string | null;
  source_url?: string | null;
  source_venue?: string | null;
  source_type: string;
  source_verification_status: string;
  source_author_verified: boolean;
  similarity?: number | null;
  keyword_rank?: number | null;
}): RetrievalMatch {
  const content = row.content ?? "";
  return {
    chunk: {
      id: row.chunk_id,
      sourceDocumentId: row.source_document_id,
      projectId: row.project_id,
      userId: row.user_id,
      chunkIndex: row.chunk_index,
      content,
      pageNumber: row.page_number ?? undefined,
      sectionHeading: row.section_heading ?? (typeof row.metadata?.section_heading === "string" ? row.metadata.section_heading : undefined),
      tokenCount: row.token_count ?? undefined,
      embeddingStatus: normalizeEmbeddingStatus(row.embedding_status),
      embeddingModel: row.embedding_model ?? undefined,
      embeddingDimensions: row.embedding_dimensions ?? undefined,
      metadata: row.metadata ?? {},
      createdAt: row.created_at
    },
    source: {
      id: row.source_document_id,
      title: row.source_title,
      authors: row.source_authors,
      year: row.source_year ?? "",
      doi: row.source_doi ?? "",
      url: row.source_url ?? "",
      venue: row.source_venue ?? "",
      sourceType: row.source_type as SourceDocument["sourceType"],
      verificationStatus: row.source_verification_status as SourceDocument["verificationStatus"],
      authorVerified: row.source_author_verified
    },
    score: row.similarity ?? row.keyword_rank ?? 0,
    matchType: row.similarity == null ? "keyword" : "vector",
    evidenceExcerpt: content.slice(0, 600)
  };
}

function normalizeEmbeddingStatus(value?: string | null) {
  if (value === "Embedded" || value === "Failed" || value === "Pending" || value === "Needs Review") {
    return value;
  }

  return "Not started";
}
