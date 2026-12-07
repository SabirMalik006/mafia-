"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, UserRound } from "lucide-react";
import type { PublicGame } from "@/lib/types";
import {
  apiFetch,
  clearPlayer,
  errorMessage,
  getPlayer,
  randomDefaultName,
  setPlayer,
  type StoredPlayer,
} from "@/lib/client";
import PlayerLobby from "./PlayerLobby";
import { Button, Field, Panel, Pill } from "./ui";

type Props = {
  gameId: string;
};

export default function JoinScreen({ gameId }: Props) {
  const [ready, setReady] = useState(false);
  const [player, setPlayerState] = useState<StoredPlayer | null>(null);
  const [game, setGame] = useState<PublicGame | null>(null);
  const [gameError, setGameError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPlayerState(getPlayer(gameId));
    setDisplayName(randomDefaultName());
    setReady(true);
    apiFetch<PublicGame>(`/api/games/${gameId}`)
      .then(setGame)
      .catch((err) => setGameError(errorMessage(err, "Game not found.")));
  }, [gameId]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const joined = await apiFetch<{
        gameId: string;
        playerId: string;
        displayName: string;
        accessToken: string;
      }>(`/api/games/${gameId}/join`, {
        method: "POST",
        body: { displayName },
      });
      const stored: StoredPlayer = {
        token: joined.accessToken,
        playerId: joined.playerId,
        displayName: joined.displayName,
      };
      setPlayer(gameId, stored);
      setPlayerState(stored);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  if (!ready) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-plum" />
      </div>
    );
  }

  if (player) {
    return (
      <PlayerLobby
        gameId={gameId}
        playerId={player.playerId}
        displayName={player.displayName}
        onLeave={() => {
          clearPlayer(gameId);
          setPlayerState(null);
        }}
      />
    );
  }

  if (gameError) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-xl font-bold text-bone">Game not found</h1>
        <p className="mt-2 text-sm text-mist">{gameError}</p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-edge px-5 text-sm font-semibold text-plum hover:border-plum/60"
        >
          <ArrowLeft className="h-4 w-4" /> Back home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-20 pt-6">
      <Link
        href="/"
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-mist transition-colors hover:text-bone"
      >
        <ArrowLeft className="h-4 w-4" /> Home
      </Link>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-mist uppercase">
              You&apos;ve been invited
            </p>
            <h1 className="font-display truncate text-2xl font-bold text-bone sm:text-3xl">
              {game?.name ?? "Loading…"}
            </h1>
          </div>
          {game ? (
            <Pill
              tone={
                game.status === "started"
                  ? "live"
                  : game.status === "completed"
                    ? "done"
                    : "neutral"
              }
            >
              {game.status === "started" ? "In Progress" : game.status}
            </Pill>
          ) : null}
        </div>

        <Panel>
          <form onSubmit={join} className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-edge bg-abyss/60 px-3 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-plum/30 to-blood/25 text-plum">
                <UserRound className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs text-mist">Player ID</p>
                <p className="font-mono text-sm tracking-wider text-bone">
                  Auto-generated on join
                </p>
              </div>
            </div>

            <Field
              label="Player Name"
              placeholder="ShadowWolf"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value.slice(0, 24))}
              minLength={2}
              maxLength={24}
              required
              autoFocus
            />

            {game && game.status !== "lobby" ? (
              <p className="rounded-xl border border-blood/40 bg-blood/10 px-4 py-3 text-sm text-blood">
                {game.status === "started"
                  ? "This game has already started — new players can't join."
                  : "This game has ended."}
              </p>
            ) : null}

            {error ? (
              <p className="rounded-xl border border-blood/40 bg-blood/10 px-4 py-3 text-sm text-blood">
                {error}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={busy || (game !== null && game.status !== "lobby")}
              className="w-full"
            >
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Joining…
                </>
              ) : (
                "Join Game"
              )}
            </Button>
          </form>
        </Panel>

        <p className="mt-4 text-center text-xs text-mist/70">
          No account needed — your identity is stored privately on this device.
        </p>
      </motion.div>
    </div>
  );
}
