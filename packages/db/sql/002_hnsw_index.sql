-- HNSW index for cosine similarity (create after initial ingest in dev if desired)
CREATE INDEX IF NOT EXISTS chunks_embedding_hnsw_idx
ON chunks
USING hnsw (embedding vector_cosine_ops);