export const DEFAULT_REFUSAL_MESSAGE =
  "I don't know based on the company documents available to you.";

export const CALLER_TEAM_SLUGS = ["hr", "finance", "general"] as const;

export type CallerTeamSlug = (typeof CALLER_TEAM_SLUGS)[number];

export const DOCUMENT_TEAM_TAGS = ["hr", "finance", "all"] as const;

export type DocumentTeamTag = (typeof DOCUMENT_TEAM_TAGS)[number];

/** Document visibility: which document.team values a caller team may see */
export function visibleDocumentTeams(
  callerTeam: CallerTeamSlug,
): readonly string[] {
  switch (callerTeam) {
    case "hr":
      return ["hr", "all"];
    case "finance":
      return ["finance", "all"];
    case "general":
      return ["all"];
    default:
      return ["all"];
  }
}