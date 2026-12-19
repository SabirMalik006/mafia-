"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, ShieldOff } from "lucide-react";
import type { JoinGameResponse, MeResponse, PublicGame } from "@/lib/types";
import {
  apiFetch,
  clearPlayer,
  errorMessage,
  getPlayer,
  setPlayer,
  type CompressedPhoto,
  type StoredPlayer,
} from "@/lib/client";
import PhotoCapture from "./PhotoCapture";
import PlayerLobby from "./PlayerLobby";
import { Button, Panel, Pill } from "./ui";

type Props = {
  gameId: string;
};

export default function JoinScreen({ gameId }: Props) {
  const [ready, setReady] = useState(false);
  const [player, setPlayerState] = useState<StoredPlayer | null>(null);
  const [removed, setRemoved] = useState(false);
  const [game, setGame] = useState<PublicGame | null>(null);
  const [gameError, setGameError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<CompressedPhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch<PublicGame>(`/api/games/${gameId}`)
      .then(setGame)
      .catch((err) => {
        if (!cancelled) setGameError(errorMessage(err, "Game not found."));
      });

    const stored = getPlayer(gameId);
    if (!stored) {
      setReady(true);
      return () => {
        cancelled = true;
      };
    }

    function applyMe(me: MeResponse, storedPlayer: StoredPlayer) {
      const updated: StoredPlayer = {
        ...storedPlayer,
        displayName: me.displayName,
        photoUrl: me.photoUrl,
      };
      setPlayer(gameId, updated);
      setPlayerState(updated);
      setRemoved(me.status === "removed");
      setReady(true);
    }

    apiFetch<MeResponse>(`/api/games/${gameId}/me`, { token: stored.token })
      .then((me) => {
        if (cancelled) return;
        if (me.status === "removed") {
          setRemoved(true);
          setReady(true);
          pollRef.current = setInterval(() => {
            apiFetch<MeResponse>(`/api/games/${gameId}/me`, { token: stored.token })
              .then((update) => {
                if (update.status === "active") {
                  if (pollRef.current) clearInterval(pollRef.current);
                  applyMe(update, stored);
                }
              })
              .catch(() => undefined);
          }, 3000);
        } else {
          applyMe(me, stored);
        }
      })
      .catch(() => {
        if (cancelled) return;
        clearPlayer(gameId);
        setReady(true);
      });

    return () => {
      cancelled = true;
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [gameId]);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (!photo) {
      setError("Take a photo or choose one from your gallery.");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("photo", photo.blob, "photo.jpg");
      const joined = await apiFetch<JoinGameResponse>(`/api/games/${gameId}/join`, {
        method: "POST",
        body: form,
      });

      const stored: StoredPlayer = {
        token: joined.accessToken,
        playerId: joined.playerId,
        displayName: joined.displayName,
        photoUrl: joined.photoUrl ?? "",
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

  if (player && !removed) {
    return (
      <PlayerLobby
        gameId={gameId}
        playerId={player.playerId}
        displayName={player.displayName}
        photoUrl={player.photoUrl ?? ""}
        onLeave={() => {
          clearPlayer(gameId);
          setPlayerState(null);
        }}
      />
    );
  }

  if (removed) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-3xl p-6"
        >
          <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-blood/40 bg-blood/10">
            <ShieldOff className="h-8 w-8 text-blood" />
          </span>
          <h1 className="font-display text-xl font-bold text-bone">Removed by host</h1>
          <p className="mt-2 text-sm leading-relaxed text-mist">
            The host removed you from this game. You will rejoin automatically as soon as the
            host allows you back.
          </p>
          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-mist">
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.1, ease: "linear" }}
              className="h-4 w-4 rounded-full border-2 border-plum/30 border-t-plum"
            />
            Waiting for host&rsquo;s approval&hellip;
          </div>
        </motion.div>
        <Link
          href="/"
          className="mt-5 inline-flex items-center gap-1.5 text-sm text-mist hover:text-bone"
        >
          <ArrowLeft className="h-4 w-4" /> Leave
        </Link>
      </div>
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
          <form onSubmit={join} className="space-y-5">
            <p className="text-center text-sm text-mist">
              Add your photo so the host knows who&apos;s at the table.
            </p>

            <PhotoCapture
              photo={photo}
              onChange={setPhoto}
              disabled={busy}
              allowGallery={game?.allowGalleryUpload ?? true}
            />

            {game && game.status !== "lobby" ? (
              <p className="rounded-xl border border-blood/40 bg-blood/10 px-4 py-3 text-center text-sm text-blood">
                {game.status === "started"
                  ? "This game has already started — new players can't join."
                  : "This game has ended."}
              </p>
            ) : null}

            {error ? (
              <p className="rounded-xl border border-blood/40 bg-blood/10 px-4 py-3 text-center text-sm text-blood">
                {error}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={busy || !photo || (game !== null && game.status !== "lobby")}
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
          No name needed — your photo is your identity. Your random nickname is generated
          automatically.
        </p>
      </motion.div>
    </div>
  );
}
