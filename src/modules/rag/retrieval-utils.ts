import type { RetrievalMatch, SourceGroundedContextPacket } from "@/modules/core/types";
import { cosineSimilarity } from "./embeddings";

export function buildContextPacket(query: string, matches: RetrievalMatch[]): SourceGroundedContextPacket {
  return {
    query,
    matches,
    warnings: [
      "Context packets are retrieval inputs only; they are not manuscript claims.",
      "Authors must verify every excerpt against the original source before use.",
      "LLM generation is not enabled in this phase."
    ],
    generatedAt: new Date().toISOString()
  };
}

export function keywordFallbackSearch(query: string, matches: RetrievalMatch[], limit = 8): RetrievalMatch[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return matches
    .map((match) => {
      const haystack = `${match.chunk.content} ${match.source.title} ${match.source.authors}`.toLowerCase();
      const hits = terms.filter((term) => haystack.includes(term)).length;
      return { ...match, score: hits / Math.max(terms.length, 1), matchType: "keyword" as const };
    })
    .filter((match) => match.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}

export function deterministicVectorSearch(queryEmbedding: number[], indexedMatches: Array<RetrievalMatch & { embedding: number[] }>, limit = 8): RetrievalMatch[] {
  return indexedMatches
    .map(({ embedding, ...match }) => ({
      ...match,
      score: cosineSimilarity(queryEmbedding, embedding),
      matchType: "vector" as const
    }))
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}
