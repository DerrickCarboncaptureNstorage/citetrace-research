import { describe, expect, it } from "vitest";
import type { RetrievalMatch } from "@/modules/core/types";
import { createDeterministicEmbedding } from "./embeddings";
import { buildContextPacket, deterministicVectorSearch, keywordFallbackSearch } from "./retrieval-utils";

const baseMatch: RetrievalMatch = {
  chunk: {
    id: "chunk-1",
    sourceDocumentId: "source-1",
    projectId: "project-1",
    chunkIndex: 0,
    content: "Basalt mineral trapping monitoring evidence excerpt.",
    embeddingStatus: "Embedded",
    metadata: {},
    createdAt: "2026-05-09T00:00:00.000Z"
  },
  source: {
    id: "source-1",
    title: "Author supplied source",
    authors: "Verified Author",
    year: "2025",
    doi: "",
    url: "",
    venue: "",
    sourceType: "Manual",
    verificationStatus: "Verified",
    authorVerified: true
  },
  score: 0,
  matchType: "keyword",
  evidenceExcerpt: "Basalt mineral trapping monitoring evidence excerpt."
};

describe("retrieval utilities", () => {
  it("performs deterministic keyword fallback ranking", () => {
    const matches = keywordFallbackSearch("basalt monitoring", [baseMatch]);
    expect(matches).toHaveLength(1);
    expect(matches[0].score).toBeGreaterThan(0);
    expect(matches[0].matchType).toBe("keyword");
  });

  it("builds source-grounded context packets without generated claims", () => {
    const packet = buildContextPacket("basalt", [baseMatch]);
    expect(packet.matches[0].source.title).toBe("Author supplied source");
    expect(packet.warnings.some((warning) => warning.includes("not manuscript claims"))).toBe(true);
  });

  it("ranks deterministic vector matches", () => {
    const query = createDeterministicEmbedding("basalt monitoring");
    const embedding = createDeterministicEmbedding(baseMatch.chunk.content);
    const matches = deterministicVectorSearch(query, [{ ...baseMatch, embedding }]);
    expect(matches[0].matchType).toBe("vector");
    expect(matches[0].score).toBeGreaterThan(0);
  });
});
