"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Loader2, Minus, Plus } from "lucide-react";
import { apiFetch, errorMessage, setHostToken } from "@/lib/client";
import { DEFAULT_ROLE_CONFIGURATION, totalRoleCount } from "@/lib/roles";
import type { CreateGameResponse, RoleConfig } from "@/lib/types";
import RoleConfigEditor from "@/components/RoleConfigEditor";
import { Button, Field, Panel, SectionTitle } from "@/components/ui";

export default function CreatePage() {
  const router = useRouter();
  const [gameName, setGameName] = useState("");
  const [hostName, setHostName] = useState("");
  const [maxPlayers, setMaxPlayers] = useState("0");
  const maxPlayersNum = Number(maxPlayers) || 0;
  const [config, setConfig] = useState<RoleConfig[]>(DEFAULT_ROLE_CONFIGURATION);
  const [autoFill, setAutoFill] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);

    const total = totalRoleCount(config);
    if (maxPlayersNum === 1) {
      setError("Max players must be at least 2, or 0 for unlimited.");
      return;
    }
    if (!autoFill && total > maxPlayersNum && maxPlayersNum > 0) {
      setError(`Configured roles (${total}) exceed max players (${maxPlayersNum}).`);
      return;
    }

    setBusy(true);
    try {
      const created = await apiFetch<CreateGameResponse>("/api/games", {
        method: "POST",
        body: {
          name: gameName,
          hostName,
          maxPlayers: maxPlayersNum,
          roleConfiguration: config,
          autoFillCivilians: autoFill,
        },
      });
      setHostToken(created.gameId, created.hostToken);
      router.push(`/host/${created.gameId}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 pb-20 pt-6">
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-mist transition-colors hover:text-bone"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <h1 className="font-display text-2xl font-bold text-bone sm:text-3xl">Create a Game</h1>
        <p className="mt-1.5 mb-6 text-sm text-mist">
          Set the table, configure the roles, then share the link.
        </p>

        <form onSubmit={submit} className="space-y-5">
          <Panel>
            <SectionTitle>Details</SectionTitle>
            <div className="space-y-3.5">
              <Field
                label="Game Name"
                placeholder="Friday Night Mafia"
                value={gameName}
                onChange={(e) => setGameName(e.target.value.slice(0, 60))}
                maxLength={60}
                required
              />
              <Field
                label="Host Name"
                placeholder="Your name"
                value={hostName}
                onChange={(e) => setHostName(e.target.value.slice(0, 40))}
                maxLength={40}
                required
              />
              <div>
                <span className="mb-1.5 block text-xs font-medium tracking-wide text-mist uppercase">
                  Maximum Players (optional)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease maximum players"
                    onClick={() =>
                      setMaxPlayers(maxPlayersNum <= 2 ? "0" : String(maxPlayersNum - 1))
                    }
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-edge bg-abyss/80 text-mist transition-all hover:border-plum/60 hover:text-bone active:scale-95"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    value={maxPlayers}
                    onChange={(e) =>
                      setMaxPlayers(e.target.value.replace(/\D/g, "").slice(0, 3))
                    }
                    inputMode="numeric"
                    placeholder="0"
                    className="h-12 min-w-0 flex-1 rounded-xl border border-edge bg-abyss/80 px-4 text-center text-bone placeholder:text-mist/50 outline-none transition-colors focus:border-plum/70 focus:ring-2 focus:ring-plum/25"
                  />
                  <button
                    type="button"
                    aria-label="Increase maximum players"
                    onClick={() =>
                      setMaxPlayers(
                        maxPlayersNum === 0
                          ? "2"
                          : String(Math.min(100, maxPlayersNum === 1 ? 2 : maxPlayersNum + 1))
                      )
                    }
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-edge bg-abyss/80 text-mist transition-all hover:border-plum/60 hover:text-bone active:scale-95"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <span className="mt-1 block text-xs text-mist/70">
                  0 or empty = unlimited players. Minimum 2 if set.
                </span>
              </div>
            </div>
          </Panel>

          <Panel>
            <SectionTitle>Role Configuration</SectionTitle>
            <RoleConfigEditor
              value={config}
              onChange={setConfig}
              playerCount={maxPlayersNum}
              autoFill={autoFill}
            />

            <label className="mt-4 flex items-center gap-3 rounded-xl border border-edge bg-abyss/60 px-3 py-3">
              <input
                type="checkbox"
                checked={autoFill}
                onChange={(e) => setAutoFill(e.target.checked)}
                className="h-4 w-4 shrink-0 accent-[var(--color-plum)]"
              />
              <span className="text-sm text-mist">
                Auto-fill remaining players as Civilians
              </span>
            </label>
          </Panel>

          {error ? (
            <p className="rounded-xl border border-blood/40 bg-blood/10 px-4 py-3 text-sm text-blood">
              {error}
            </p>
          ) : null}

          <Button type="submit" disabled={busy} className="w-full">
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Creating…
              </>
            ) : (
              <>
                Create Game <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
