import {
  visibleDocumentTeams,
  type CallerTeamSlug,
} from "@ska/core";

export function teamFilterSql(
  callerTeam: CallerTeamSlug,
  paramStartIndex = 1,
): {
  clause: string;
  params: string[];
} {
  const teams = visibleDocumentTeams(callerTeam);
  const placeholders = teams
    .map((_, i) => `$${paramStartIndex + i}`)
    .join(", ");
  return {
    clause: `d.team IN (${placeholders})`,
    params: [...teams],
  };
}