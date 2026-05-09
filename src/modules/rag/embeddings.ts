export type EmbeddingProviderInput = {
  text: string;
  model?: string;
};

export type EmbeddingProviderResult = {
  status: "completed" | "not_configured" | "failed";
  embedding: number[] | null;
  model: string;
  dimensions: number;
  message: string;
};

export interface EmbeddingProvider {
  name: string;
  embed(input: EmbeddingProviderInput): Promise<EmbeddingProviderResult>;
}

export class OpenAICompatibleEmbeddingProvider implements EmbeddingProvider {
  name = "openai-compatible";

  async embed(input: EmbeddingProviderInput): Promise<EmbeddingProviderResult> {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = input.model ?? process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small";
    const baseUrl = process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";

    if (!apiKey) {
      return {
        status: "not_configured",
        embedding: null,
        model,
        dimensions: 0,
        message: "OPENAI_API_KEY is not configured. Embeddings were not created."
      };
    }

    const response = await fetch(`${baseUrl}/embeddings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        input: input.text
      })
    });

    if (!response.ok) {
      return {
        status: "failed",
        embedding: null,
        model,
        dimensions: 0,
        message: `Embedding request failed with status ${response.status}.`
      };
    }

    const payload = await response.json() as { data?: Array<{ embedding?: number[] }> };
    const embedding = payload.data?.[0]?.embedding ?? null;

    return {
      status: embedding ? "completed" : "failed",
      embedding,
      model,
      dimensions: embedding?.length ?? 0,
      message: embedding ? "Embedding created." : "Embedding response did not include a vector."
    };
  }
}

export class MockEmbeddingProvider implements EmbeddingProvider {
  name = "mock-deterministic";

  constructor(private dimensions = 16) {}

  async embed(input: EmbeddingProviderInput): Promise<EmbeddingProviderResult> {
    const embedding = createDeterministicEmbedding(input.text, this.dimensions);
    return {
      status: "completed",
      embedding,
      model: "mock-deterministic",
      dimensions: embedding.length,
      message: "Deterministic demo embedding created. Do not use for research retrieval quality."
    };
  }
}

export function getDefaultEmbeddingProvider() {
  return process.env.OPENAI_API_KEY ? new OpenAICompatibleEmbeddingProvider() : new MockEmbeddingProvider();
}

export function createDeterministicEmbedding(text: string, dimensions = 16) {
  const vector = Array.from({ length: dimensions }, () => 0);
  const normalized = text.trim().toLowerCase();

  for (let index = 0; index < normalized.length; index += 1) {
    const bucket = index % dimensions;
    vector[bucket] += normalized.charCodeAt(index) / 255;
  }

  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map((value) => Number((value / magnitude).toFixed(8)));
}

export function cosineSimilarity(left: number[], right: number[]) {
  if (left.length === 0 || right.length === 0 || left.length !== right.length) {
    return 0;
  }

  const dot = left.reduce((sum, value, index) => sum + value * right[index], 0);
  const leftMagnitude = Math.sqrt(left.reduce((sum, value) => sum + value * value, 0));
  const rightMagnitude = Math.sqrt(right.reduce((sum, value) => sum + value * value, 0));

  if (!leftMagnitude || !rightMagnitude) {
    return 0;
  }

  return dot / (leftMagnitude * rightMagnitude);
}
