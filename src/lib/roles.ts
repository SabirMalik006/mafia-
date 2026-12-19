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

export function normalizeRoleConfig(config: unknown): RoleConfig[] {
  if (!Array.isArray(config)) return [];
  return config.map((role) => {
    const item = (role ?? {}) as Partial<RoleConfig>;
    const team: Team = item.team === "mafia" || item.team === "neutral" ? item.team : "town";
    return {
      name: String(item.name ?? "").trim(),
      team,
      count: Number.isInteger(item.count) ? Math.max(0, item.count as number) : 0,
      description: String(item.description ?? "").trim(),
      ability: String(item.ability ?? "").trim(),
    };
  });
}

function scaleToPlayerCount(config: RoleConfig[], playerCount: number): RoleConfig[] {
  const total = totalRoleCount(config);
  if (total <= playerCount || total === 0) return config;

  const exact = config.map((role) => (role.count * playerCount) / total);
  const counts = exact.map((value) => Math.floor(value));
  let remainder = playerCount - counts.reduce((sum, count) => sum + count, 0);
  const byFraction = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  let cursor = 0;
  while (remainder > 0) {
    counts[byFraction[cursor % byFraction.length].index] += 1;
    remainder -= 1;
    cursor += 1;
  }

  if (playerCount >= 2) {
    const mafiaIndexes = config
      .map((role, index) => (role.team === "mafia" ? index : -1))
      .filter((index) => index >= 0);
    const nonMafiaIndexes = config
      .map((role, index) => (role.team !== "mafia" ? index : -1))
      .filter((index) => index >= 0);

    if (mafiaIndexes.length > 0) {
      const mafiaTotal = mafiaIndexes.reduce((sum, index) => sum + counts[index], 0);
      if (mafiaTotal === 0 && nonMafiaIndexes.length > 0) {
        const donor = nonMafiaIndexes.reduce((best, index) =>
          counts[index] > counts[best] ? index : best
        );
        if (counts[donor] > 0) {
          counts[donor] -= 1;
          counts[mafiaIndexes[0]] += 1;
        }
      } else if (mafiaTotal === playerCount && nonMafiaIndexes.length > 0) {
        counts[mafiaIndexes[0]] -= 1;
        const receiver = nonMafiaIndexes.reduce((best, index) =>
          counts[index] > counts[best] ? index : best
        );
        counts[receiver] += 1;
      }
    }
  }

  return config.map((role, index) => ({ ...role, count: counts[index] }));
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
    if (!autoFillCivilians && role.count > playerCount) {
      return `${role.name} count exceeds the number of players.`;
    }
  }
  const total = totalRoleCount(config);
  if (!autoFillCivilians && total > playerCount) {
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
  const scaled = scaleToPlayerCount(normalizeRoleConfig(config), playerCount);
  const pool: AssignedRole[] = [];
  for (const role of scaled) {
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
