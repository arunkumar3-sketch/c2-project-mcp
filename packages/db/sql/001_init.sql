-- Secure Knowledge Assistant — initial schema (Phase 0/1)
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
  key_hash TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS api_keys_active_hash_idx ON api_keys (key_hash)
WHERE revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id TEXT NOT NULL UNIQUE,
  team TEXT NOT NULL CHECK (team IN ('hr', 'finance', 'all')),
  title TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS document_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  doc_date DATE,
  status TEXT NOT NULL DEFAULT 'current' CHECK (status IN ('current', 'superseded')),
  indexed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (document_id, version)
);

CREATE UNIQUE INDEX IF NOT EXISTS document_versions_one_current_idx
ON document_versions (document_id)
WHERE status = 'current';

CREATE TABLE IF NOT EXISTS sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id UUID NOT NULL REFERENCES document_versions (id) ON DELETE CASCADE,
  section_slug TEXT NOT NULL,
  section_title TEXT NOT NULL,
  level INT NOT NULL,
  parent_section_id UUID REFERENCES sections (id) ON DELETE SET NULL,
  order_index INT NOT NULL DEFAULT 0,
  UNIQUE (version_id, section_slug, level)
);

-- embedding dimension default 384; alter via migration if model changes
CREATE TABLE IF NOT EXISTS chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id UUID NOT NULL REFERENCES sections (id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding VECTOR(384),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS chunks_section_id_idx ON chunks (section_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  team_slug TEXT,
  auth_type TEXT,
  tool_or_route TEXT NOT NULL,
  query_redacted TEXT,
  outcome TEXT NOT NULL,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS audit_logs_at_idx ON audit_logs (at DESC);