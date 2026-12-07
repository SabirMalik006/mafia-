import type { AssignedRole, RoleConfig, Team } from "./types";

export const ROLE_TEAMS: Team[] = ["mafia", "town", "neutral"];

export const DEFAULT_ROLE_CONFIGURATION: RoleConfig[] = [
  {
    name: "Mafia",
    count: 2,
    team: "mafia",
    description: "Each night, secretly eliminate one player.",
    ability: "Night Kill",
  },
  {
    name: "Doctor",
    count: 1,
    team: "town",
    description: "Each night, protect one player from the Mafia.",
    ability: "Protect",
  },
  {
    name: "Detective",
    count: 1,
    team: "town",
    description: "Each night, investigate one player's allegiance.",
    ability: "Investigate",
  },
  {
    name: "Civilian",
    count: 1,
    team: "town",
    description: "No night power. Find the Mafia before they find you.",
    ability: "None",
  },
];

export const FALLBACK_CIVILIAN: RoleConfig = {
  name: "Civilian",
  count: 0,
  team: "town",
  description: "No night power. Find the Mafia before they find you.",
  ability: "None",
};

export function totalRoleCount(config: RoleConfig[]): number {
  return config.reduce((sum, role) => sum + role.count, 0);
}

export function validateRoleConfiguration(
  config: RoleConfig[],
  playerCount: number,
  autoFillCivilians: boolean
): string | null {
  if (config.length === 0) return "Configure at least one role.";
  for (const role of config) {
    if (!role.name.trim()) return "Every role needs a name.";
    if (!Number.isInteger(role.count) || role.count < 0) {
      return `Invalid count for ${role.name}.`;
    }
    if (role.count > playerCount) {
      return `${role.name} count exceeds the number of players.`;
    }
  }
  const total = totalRoleCount(config);
  if (total > playerCount) {
    return `Configured roles total ${total}, but only ${playerCount} players joined.`;
  }
  if (total < playerCount && !autoFillCivilians) {
    return `Configured roles total ${total}. Add ${playerCount - total} more or enable auto-fill Civilians.`;
  }
  return null;
}

export function buildRolePool(
  config: RoleConfig[],
  playerCount: number,
  autoFillCivilians: boolean
): AssignedRole[] {
  const pool: AssignedRole[] = [];
  for (const role of config) {
    for (let i = 0; i < role.count; i++) {
      pool.push({
        name: role.name.trim(),
        team: role.team,
        description: role.description.trim(),
        ability: role.ability.trim(),
      });
    }
  }
  if (pool.length < playerCount && autoFillCivilians) {
    while (pool.length < playerCount) {
      pool.push({ ...FALLBACK_CIVILIAN });
    }
  }
  return pool.slice(0, playerCount);
}
