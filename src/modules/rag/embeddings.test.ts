import { describe, expect, it } from "vitest";
import { MockEmbeddingProvider, createDeterministicEmbedding, cosineSimilarity } from "./embeddings";

describe("embedding provider foundation", () => {
  it("creates deterministic mock embeddings for demo retrieval", async () => {
    const provider = new MockEmbeddingProvider(8);
    const first = await provider.embed({ text: "basalt mineral trapping" });
    const second = await provider.embed({ text: "basalt mineral trapping" });

    expect(first.status).toBe("completed");
    expect(first.embedding).toEqual(second.embedding);
    expect(first.dimensions).toBe(8);
    expect(first.model).toBe("mock-deterministic");
  });

  it("scores identical deterministic embeddings above unrelated text", () => {
    const query = createDeterministicEmbedding("carbon storage monitoring", 8);
    const same = createDeterministicEmbedding("carbon storage monitoring", 8);
    const other = createDeterministicEmbedding("journal disclosure checklist", 8);

    expect(cosineSimilarity(query, same)).toBeGreaterThan(cosineSimilarity(query, other));
  });
});
