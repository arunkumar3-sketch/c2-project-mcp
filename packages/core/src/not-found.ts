import { DEFAULT_REFUSAL_MESSAGE } from "./constants.js";

/** Same message for missing vs forbidden resources (no existence leak). */
export const GENERIC_NOT_FOUND_MESSAGE = DEFAULT_REFUSAL_MESSAGE;

export const GENERIC_NOT_FOUND_ERROR = "not_found" as const;

export interface GenericNotFoundPayload {
  error: typeof GENERIC_NOT_FOUND_ERROR;
  message: string;
}

export function genericNotFoundPayload(
  message: string = GENERIC_NOT_FOUND_MESSAGE,
): GenericNotFoundPayload {
  return { error: GENERIC_NOT_FOUND_ERROR, message };
}