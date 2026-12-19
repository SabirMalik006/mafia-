"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { PlayerSummary } from "@/lib/types";
import {
  apiFetch,
  clearPlayer,
  getPlayer,
  setPlayer,
  type StoredPlayer,
} from "@/lib/client";
import PlayerLobby from "@/components/PlayerLobby";

type Props = {
  gameId: string;
  urlToken: string | null;
};

export default function PlayView({ gameId, urlToken }: Props) {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ready" | "invalid">("loading");
  const [player, setPlayerState] = useState<StoredPlayer | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function resolve() {
      const existing = getPlayer(gameId);

      if (urlToken) {
        try {
          const data = await apiFetch<{ players: PlayerSummary[]; me: PlayerSummary | null }>(
            `/api/games/${gameId}/players`,
            { token: urlToken }
          );
          if (!data.me) throw new Error("Invalid player link.");
          const stored: StoredPlayer = {
            token: urlToken,
            playerId: data.me.playerId,
            displayName: data.me.displayName,
          };
          setPlayer(gameId, stored);
          window.history.replaceState(null, "", `/play/${gameId}`);
          if (!cancelled) {
            setPlayerState(stored);
            setState("ready");
          }
        } catch (err) {
          if (!cancelled) {
            if (existing) {
              setPlayerState(existing);
              setState("ready");
            } else {
              console.error(err);
              setState("invalid");
            }
          }
        }
        return;
      }

      if (existing) {
        if (!cancelled) {
          setPlayerState(existing);
          setState("ready");
        }
        return;
      }

      if (!cancelled) setState("invalid");
    }

    resolve();
    return () => {
      cancelled = true;
    };
  }, [gameId, urlToken]);

  if (state === "loading") {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-plum" />
      </div>
    );
  }

  if (state === "invalid" || !player) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-xl font-bold text-bone">Link not recognised</h1>
        <p className="mt-2 text-sm text-mist">
          This personal link is invalid or belongs to another device.
        </p>
        <button
          type="button"
          onClick={() => router.push(`/game/${gameId}`)}
          className="mt-6 inline-flex min-h-11 items-center rounded-xl border border-edge px-5 text-sm font-semibold text-plum transition-colors hover:border-plum/60"
        >
          Go to the game
        </button>
      </div>
    );
  }

  return (
    <PlayerLobby
      gameId={gameId}
      playerId={player.playerId}
      displayName={player.displayName}
      photoUrl={player.photoUrl ?? ""}
      onLeave={() => {
        clearPlayer(gameId);
        setState("invalid");
      }}
    />
  );
}
