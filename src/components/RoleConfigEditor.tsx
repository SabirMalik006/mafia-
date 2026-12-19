"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import type { RoleConfig } from "@/lib/types";
import { Button } from "./ui";

type Props = {
  value: RoleConfig[];
  onChange: (value: RoleConfig[]) => void;
  disabled?: boolean;
  playerCount: number;
  autoFill?: boolean;
};

function teamForName(name: string): RoleConfig["team"] {
  return /mafia|killer|godfather/i.test(name) ? "mafia" : "town";
}

export default function RoleConfigEditor({
  value,
  onChange,
  disabled,
  playerCount,
  autoFill = true,
}: Props) {
  const total = value.reduce((sum, role) => sum + role.count, 0);
  const overLimit = total > playerCount && playerCount > 0 && !autoFill;

  function update(index: number, patch: Partial<RoleConfig>) {
    onChange(
      value.map((role, i) => {
        if (i !== index) return role;
        const next = { ...role, ...patch };
        if (patch.name !== undefined) next.team = teamForName(patch.name);
        return next;
      })
    );
  }

  function setCount(index: number, count: number) {
    update(index, { count: Math.min(99, Math.max(0, count)) });
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function addRole() {
    onChange([...value, { name: "", count: 1, team: "town", description: "", ability: "" }]);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-mist">
          {total} role{total === 1 ? "" : "s"} configured
          {playerCount > 0 ? ` · ${playerCount} player${playerCount === 1 ? "" : "s"}` : ""}
        </span>
        <span
          className={`text-xs font-semibold ${
            overLimit ? "text-blood" : "text-plum"
          }`}
        >
          {total}/{playerCount || "?"}
          {!overLimit && total > playerCount && playerCount > 0 ? " · auto-fit" : ""}
        </span>
      </div>

      <div className="space-y-2.5">
        {value.map((role, index) => (
          <div key={index} className="rounded-xl border border-edge bg-abyss/60 p-3">
            <div className="flex items-center gap-2">
              <input
                value={role.name}
                disabled={disabled}
                onChange={(e) => update(index, { name: e.target.value })}
                placeholder="Role name"
                className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-bone placeholder:text-mist/50 outline-none disabled:opacity-60"
              />
              <div className="flex shrink-0 items-center gap-1 rounded-lg border border-edge bg-abyss">
                <button
                  type="button"
                  aria-label={`Decrease ${role.name || "role"} count`}
                  disabled={disabled || role.count <= 0}
                  onClick={() => setCount(index, role.count - 1)}
                  className="flex h-8 w-8 items-center justify-center text-mist transition-colors hover:text-bone disabled:opacity-30"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  value={role.count}
                  disabled={disabled}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
                    setCount(index, digits === "" ? 0 : Number(digits));
                  }}
                  inputMode="numeric"
                  aria-label={`${role.name || "Role"} count`}
                  className="h-8 w-8 bg-transparent text-center text-sm font-semibold text-bone outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  aria-label={`Increase ${role.name || "role"} count`}
                  disabled={disabled || role.count >= 99}
                  onClick={() => setCount(index, role.count + 1)}
                  className="flex h-8 w-8 items-center justify-center text-mist transition-colors hover:text-bone disabled:opacity-30"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <button
                type="button"
                aria-label={`Remove ${role.name || "role"}`}
                disabled={disabled}
                onClick={() => remove(index)}
                className="shrink-0 rounded-lg p-2 text-mist transition-colors hover:text-blood disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <input
              value={role.description}
              disabled={disabled}
              onChange={(e) => update(index, { description: e.target.value })}
              placeholder="Description"
              className="mt-2 w-full bg-transparent text-xs text-mist placeholder:text-mist/40 outline-none disabled:opacity-60"
            />
            <input
              value={role.ability}
              disabled={disabled}
              onChange={(e) => update(index, { ability: e.target.value })}
              placeholder="Special ability (e.g. Night Kill)"
              className="mt-1 w-full bg-transparent text-xs text-mist placeholder:text-mist/40 outline-none disabled:opacity-60"
            />
          </div>
        ))}
      </div>

      <Button variant="ghost" onClick={addRole} disabled={disabled} className="w-full">
        <Plus className="h-4 w-4" /> Add Custom Role
      </Button>
    </div>
  );
}
