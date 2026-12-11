import { pipeline } from "@xenova/transformers";

export const EMBEDDING_DIMENSION = 384;

const DEFAULT_MODEL =
  process.env.EMBEDDING_MODEL ?? "Xenova/all-MiniLM-L6-v2";

type FeatureTensor = {
  data: Float32Array;
  dims?: number[];
};

export interface EmbeddingModel {
  embed(texts: string[]): Promise<number[][]>;
  embedQuery(text: string): Promise<number[]>;
}

export async function createEmbeddingModel(): Promise<EmbeddingModel> {
  const extractor = await pipeline("feature-extraction", DEFAULT_MODEL, {
    quantized: true,
  });

  async function embedOne(text: string): Promise<number[]> {
    const out = await extractor(text, { pooling: "mean", normalize: true });
    const vec = tensorToVector(out as FeatureTensor);
    assertDimension(vec);
    return vec;
  }

  async function embedBatch(texts: string[]): Promise<number[][]> {
    const vectors: number[][] = [];
    for (const text of texts) {
      vectors.push(await embedOne(text));
    }
    return vectors;
  }

  return {
    embed: embedBatch,
    embedQuery: embedOne,
  };
}

function tensorToVector(tensor: FeatureTensor): number[] {
  const data = tensor.data;
  const dims = tensor.dims;

  if (dims && dims.length === 2) {
    const batch = dims[0];
    const dim = dims[1];
    if (batch === 1) {
      return Array.from(data.slice(0, dim));
    }
  }

  const vec = Array.from(data);
  if (vec.length === EMBEDDING_DIMENSION) {
    return vec;
  }
  if (dims && dims.length === 2 && dims[1] === EMBEDDING_DIMENSION) {
    return Array.from(data.slice(0, EMBEDDING_DIMENSION));
  }
  return vec;
}

function assertDimension(vec: number[]): void {
  if (vec.length !== EMBEDDING_DIMENSION) {
    throw new Error(
      `Embedding dimension ${vec.length} does not match expected ${EMBEDDING_DIMENSION}. Check EMBEDDING_MODEL.`,
    );
  }
}