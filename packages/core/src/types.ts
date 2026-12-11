import type { CallerTeamSlug } from "./constants.js";

export type AuthMethod = "api_key" | "jwt";

export interface TeamContext {
  teamId: string;
  teamSlug: CallerTeamSlug;
  authMethod: AuthMethod;
  keyId?: string;
  correlationId: string;
}

export interface Citation {
  doc_id: string;
  title: string;
  section: string;
  version: string;
}

export interface AskResponse {
  answer: string;
  citations: Citation[];
  refusal: boolean;
  correlation_id: string;
}