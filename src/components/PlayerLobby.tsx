"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Link2,
  Pencil,
  RefreshCw,
  Share2,
  ShieldOff,
  Users,
} from "lucide-react";
import type { PlayerSummary, PublicGame } from "@/lib/types";
import { apiFetch, getPlayerToken } from "@/lib/client";
import PlayerCard from "./PlayerCard";
import RevealRoleModal from "./RevealRoleModal";
import { Button, Panel, Pill, SectionTitle } from "./ui";

type Props = {
  gameId: string;
  playerId: string;
  displayName: string;
  photoUrl?: string;
  token?: string;
  onLeave?: () => void;
};

export default function PlayerLobby({
  gameId,
  playerId,
  displayName,
  photoUrl = "",
  onLeave,
}: Props) {
  const [game, setGame] = useState<PublicGame | null>(null);
  const [players, setPlayers] = useState<PlayerSummary[]>([]);
  const [status, setStatus] = useState<string>("loading");
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(displayName);
  const [savingName, setSavingName] = useState(false);
  const [revealOpen, setRevealOpen] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const token = getPlayerToken(gameId);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      const [info, list] = await Promise.all([
        apiFetch<PublicGame>(`/api/games/${gameId}`),
        apiFetch<{ players: PlayerSummary[] }>(`/api/games/${gameId}/players`, { token }),
      ]);
      setGame(info);
      setPlayers(list.players);
      setStatus("ready");
    } catch (err) {
      if (err instanceof Error && err.message.includes("removed")) {
        setStatus("removed");
      } else {
        setStatus("error");
      }
    }
  }, [gameId, token]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 3500);
    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const myPlayer = players.find((p) => p.playerId === playerId);
  const currentName = myPlayer?.displayName ?? displayName;
  const started = game?.status === "started";

  function copyLink() {
    const url = `${window.location.origin}/play/${gameId}?t=${token ?? ""}`;
    navigator.clipboard
      ?.writeText(url)
      .then(() => {
        setCopied(true);
        showToast("Private link copied");
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => showToast("Could not copy link"));
  }

  async function saveName() {
    const trimmed = nameDraft.trim();
    if (trimmed.length < 2) {
      showToast("Name must be at least 2 characters");
      return;
    }
    if (!token) return;
    setSavingName(true);
    try {
      await apiFetch(`/api/games/${gameId}/players/${playerId}`, {
        method: "PATCH",
        body: { displayName: trimmed },
        token,
      });
      setEditing(false);
      showToast("Display name updated");
      await refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not update name");
    } finally {
      setSavingName(false);
    }
  }

  function shareLink() {
    const url = `${window.location.origin}/play/${gameId}?t=${token ?? ""}`;
    if (navigator.share) {
      navigator.share({ title: "My Mafia role link", url }).catch(() => undefined);
    } else {
      copyLink();
    }
  }

  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="text-bone">No player identity on this device.</p>
        <a
          href={`/game/${gameId}`}
          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-edge px-5 text-sm font-semibold text-plum transition-colors hover:border-plum/60"
        >
          Join this game
        </a>
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.1, ease: "linear" }}
          className="h-9 w-9 rounded-full border-2 border-plum/30 border-t-plum"
        />
        <p className="text-sm text-mist">Joining the table&hellip;</p>
      </div>
    );
  }

  if (status === "removed") {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="glass rounded-3xl p-6">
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
        </div>
      </div>
    );
  }

  if (status === "error" || !game) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <p className="text-blood">Could not load this game.</p>
        <Button variant="ghost" className="mt-4" onClick={refresh}>
          <RefreshCw className="h-4 w-4" /> Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-24 pt-6">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-mist uppercase">
            You are playing as
          </p>
          <h1 className="font-display truncate text-2xl font-bold text-bone sm:text-3xl">
            {game.name}
          </h1>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <Pill tone={game.status === "started" ? "live" : game.status === "completed" ? "done" : "neutral"}>
            {game.status === "started" ? "In Progress" : game.status}
          </Pill>
          <span className="flex items-center gap-1 text-xs text-mist">
            <Users className="h-3.5 w-3.5" /> {players.length}
            {game.maxPlayers > 0 ? `/${game.maxPlayers}` : ""}
          </span>
        </div>
      </header>

      {game.status === "lobby" ? (
        <div className="glass mb-5 flex items-center gap-3 rounded-2xl p-4">
          <motion.span
            animate={{ opacity: [1, 0.35, 1] }}
            transition={{ repeat: Infinity, duration: 1.8 }}
            className="h-2.5 w-2.5 shrink-0 rounded-full bg-blood"
          />
          <p className="text-sm text-mist">
            Waiting for the host to start the game&hellip; Roles are assigned secretly once it
            begins.
          </p>
        </div>
      ) : null}

      {game.status === "completed" ? (
        <div className="glass mb-5 rounded-2xl p-4 text-center">
          <p className="text-sm text-mist">This game has ended. Thanks for playing.</p>
        </div>
      ) : null}

      <Panel className="mb-6">
        <SectionTitle>Your Identity</SectionTitle>
        <div className="flex items-center gap-3">
          {myPlayer?.photoUrl || photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={myPlayer?.photoUrl || photoUrl}
              alt="Your photo"
              className="h-14 w-14 shrink-0 rounded-2xl border border-white/10 object-cover"
            />
          ) : null}
          <div className="min-w-0 flex-1">
            {editing ? (
              <div className="flex gap-2">
                <input
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value.slice(0, 24))}
                  className="h-11 min-w-0 flex-1 rounded-xl border border-edge bg-abyss px-3 text-sm text-bone outline-none focus:border-plum/70"
                  autoFocus
                />
                <Button onClick={saveName} disabled={savingName} className="px-3">
                  <Check className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setNameDraft(currentName);
                    setEditing(false);
                  }}
                  className="px-3"
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <p className="truncate text-lg font-semibold text-bone">{currentName}</p>
                <button
                  type="button"
                  aria-label="Edit display name"
                  onClick={() => setEditing(true)}
                  className="rounded-lg p-1.5 text-mist transition-colors hover:text-plum"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>
            )}
            <p className="mt-1 font-mono text-[11px] tracking-wider text-mist">
              ID · {playerId}
            </p>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <Button variant="dark" onClick={copyLink} className="flex-1">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "My Link"}
          </Button>
          <Button variant="ghost" onClick={shareLink} className="flex-1">
            <Share2 className="h-4 w-4" /> Share
          </Button>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-mist/70">
          <Link2 className="h-3.5 w-3.5" /> Bookmark this link to return to your role on this
          phone.
        </p>
      </Panel>

      <SectionTitle>Players · {players.length}</SectionTitle>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {players.map((player) => (
          <PlayerCard
            key={player.playerId}
            player={player}
            isMe={player.playerId === playerId}
            revealEnabled={started}
            onReveal={() => {
              if (player.playerId === playerId) setRevealOpen(true);
              else if (started) showToast("Only your own card can be revealed.");
            }}
          />
        ))}
      </div>

      {started ? (
        <p className="mt-5 text-center text-xs text-mist/80">
          Tap <span className="font-semibold text-plum">your own card</span> to reveal your role.
          Other cards stay secret.
        </p>
      ) : null}

      {onLeave ? (
        <div className="mt-8 text-center">
          <Button variant="ghost" onClick={onLeave}>
            Leave this device
          </Button>
        </div>
      ) : null}

      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-4"
          >
            <span className="rounded-full border border-edge bg-raised px-4 py-2.5 text-sm font-medium text-bone shadow-2xl">
              {toast}
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <RevealRoleModal
        open={revealOpen}
        gameId={gameId}
        playerId={playerId}
        token={token ?? ""}
        playerName={currentName}
        onClose={() => setRevealOpen(false)}
      />
    </div>
  );
}
