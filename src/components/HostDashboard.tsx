"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Link2,
  Play,
  RefreshCw,
  Search,
  Share2,
  UserCheck,
  Users,
  Flag,
} from "lucide-react";
import type { AssignedRole, HostGame, PlayerSummary, RemovedPlayer, RoleConfig } from "@/lib/types";
import { apiFetch, errorMessage } from "@/lib/client";
import { validateRoleConfiguration } from "@/lib/roles";
import PlayerCard from "./PlayerCard";
import RoleConfigEditor from "./RoleConfigEditor";
import { Button, Field, Panel, Pill, SectionTitle } from "./ui";

type Props = {
  gameId: string;
  hostToken: string;
};

export default function HostDashboard({ gameId, hostToken }: Props) {
  const [game, setGame] = useState<HostGame | null>(null);
  const [players, setPlayers] = useState<PlayerSummary[]>([]);
  const [removedPlayers, setRemovedPlayers] = useState<RemovedPlayer[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [config, setConfig] = useState<RoleConfig[]>([]);
  const [autoFill, setAutoFill] = useState(true);
  const [allowGallery, setAllowGallery] = useState(true);
  const [gameName, setGameName] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(0);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [roles, setRoles] = useState<Record<string, AssignedRole> | null>(null);
  const [rolesVisible, setRolesVisible] = useState(false);
  const [rolesError, setRolesError] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadedRef = useRef(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [info, list] = await Promise.all([
        apiFetch<HostGame>(`/api/games/${gameId}`, { token: hostToken }),
        apiFetch<{ players: PlayerSummary[]; removed: RemovedPlayer[] }>(
          `/api/games/${gameId}/players`,
          { token: hostToken }
        ),
      ]);
      setGame(info);
      setPlayers(list.players);
      setRemovedPlayers(list.removed ?? []);
      setLoadError(null);
      if (info.status !== "started") {
        setRoles(null);
        setRolesVisible(false);
        setRolesError(null);
      }
      if (!loadedRef.current) {
        loadedRef.current = true;
        setConfig(info.roleConfiguration);
        setAutoFill(info.autoFillCivilians);
        setAllowGallery(info.allowGalleryUpload ?? true);
        setGameName(info.name);
        setMaxPlayers(info.maxPlayers);
      }
    } catch (err) {
      setLoadError(errorMessage(err));
    }
  }, [gameId, hostToken]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 3000);
    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const lobby = game?.status === "lobby";
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) || p.playerId.toLowerCase().includes(q)
    );
  }, [players, search]);

  const gameUrl =
    typeof window !== "undefined" ? `${window.location.origin}/game/${gameId}` : `/game/${gameId}`;

  function copyLink() {
    navigator.clipboard
      ?.writeText(gameUrl)
      .then(() => {
        setCopied(true);
        showToast("Game link copied");
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => showToast("Could not copy link"));
  }

  function shareLink() {
    if (navigator.share) {
      navigator.share({ title: "Join our Mafia game", url: gameUrl }).catch(() => undefined);
    } else {
      copyLink();
    }
  }

  async function saveSettings() {
    if (maxPlayers === 1) {
      showToast("Max players must be at least 2, or 0 for unlimited.");
      return;
    }
    setBusy(true);
    try {
      const updated = await apiFetch<HostGame>(`/api/games/${gameId}`, {
        method: "PATCH",
        token: hostToken,
        body: {
          name: gameName,
          maxPlayers,
          roleConfiguration: config,
          autoFillCivilians: autoFill,
          allowGalleryUpload: allowGallery,
        },
      });
      setGame(updated);
      setConfig(updated.roleConfiguration);
      setAutoFill(updated.autoFillCivilians);
      setAllowGallery(updated.allowGalleryUpload ?? true);
      setGameName(updated.name);
      setMaxPlayers(updated.maxPlayers);
      loadedRef.current = true;
      showToast("Settings saved");
    } catch (err) {
      showToast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function startGame() {
    const error = validateRoleConfiguration(config, players.length, autoFill);
    if (error) {
      showToast(error);
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/api/games/${gameId}/start`, {
        method: "POST",
        token: hostToken,
        body: { roleConfiguration: config, autoFillCivilians: autoFill },
      });
      showToast("Game started — roles assigned");
      await refresh();
    } catch (err) {
      showToast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function runReset(action: "reset" | "complete") {
    setBusy(true);
    try {
      await apiFetch(`/api/games/${gameId}/reset`, {
        method: "POST",
        token: hostToken,
        body: { action },
      });
      showToast(action === "reset" ? "New round ready" : "Game completed");
      await refresh();
    } catch (err) {
      showToast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function toggleRoles() {
    if (rolesVisible) {
      setRolesVisible(false);
      return;
    }
    setRolesError(null);
    try {
      const data = await apiFetch<{ roles: { playerId: string; role: AssignedRole | null }[] }>(
        `/api/games/${gameId}/roles`,
        { token: hostToken }
      );
      const map: Record<string, AssignedRole> = {};
      for (const entry of data.roles) {
        if (entry.role) map[entry.playerId] = entry.role;
      }
      setRoles(map);
      setRolesVisible(true);
    } catch (err) {
      setRolesError(errorMessage(err));
    }
  }

  async function allowPlayer(player: RemovedPlayer) {
    setRemovingId(player.playerId);
    try {
      await apiFetch(`/api/games/${gameId}/players/${player.playerId}/allow`, {
        method: "POST",
        token: hostToken,
      });
      showToast(`${player.displayName} allowed back in`);
      await refresh();
    } catch (err) {
      showToast(errorMessage(err));
    } finally {
      setRemovingId(null);
    }
  }

  async function removePlayer(player: PlayerSummary) {
    setRemovingId(player.playerId);
    try {
      await apiFetch(`/api/games/${gameId}/players/${player.playerId}`, {
        method: "DELETE",
        token: hostToken,
      });
      showToast(`${player.displayName} removed`);
      await refresh();
    } catch (err) {
      showToast(errorMessage(err));
    } finally {
      setRemovingId(null);
    }
  }

  if (loadError && !game) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="text-blood">{loadError}</p>
        <Button variant="ghost" className="mt-4" onClick={refresh}>
          <RefreshCw className="h-4 w-4" /> Retry
        </Button>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.1, ease: "linear" }}
          className="h-9 w-9 rounded-full border-2 border-plum/30 border-t-plum"
        />
        <p className="text-sm text-mist">Opening the control room&hellip;</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-6">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-mist uppercase">
            Host Control Room
          </p>
          <h1 className="font-display truncate text-2xl font-bold text-bone sm:text-3xl">
            {game.name}
          </h1>
          <p className="mt-1 text-xs text-mist">
            Hosted by {game.hostName} · code{" "}
            <span className="font-mono tracking-wider text-bone">{gameId}</span>
          </p>
        </div>
        <Pill
          tone={game.status === "started" ? "live" : game.status === "completed" ? "done" : "neutral"}
        >
          {game.status === "started" ? "In Progress" : game.status}
        </Pill>
      </header>

      <Panel className="mb-5">
        <SectionTitle>Invite Players</SectionTitle>
        <div className="flex items-center gap-2 rounded-xl border border-edge bg-abyss px-3 py-2.5">
          <Link2 className="h-4 w-4 shrink-0 text-mist" />
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-mist sm:text-sm">
            {gameUrl}
          </span>
        </div>
        <div className="mt-3 flex gap-2">
          <Button onClick={copyLink} className="flex-1">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy Link"}
          </Button>
          <Button variant="dark" onClick={shareLink} className="flex-1">
            <Share2 className="h-4 w-4" /> Share
          </Button>
        </div>
      </Panel>

      <Panel className="mb-5">
        <div className="flex items-center justify-between">
          <SectionTitle>Players · {players.length}</SectionTitle>
          {game.maxPlayers > 0 ? (
            <span className="text-xs text-mist">max {game.maxPlayers}</span>
          ) : null}
        </div>

        <div className="relative mb-3">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-mist" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or player ID"
            className="h-11 w-full rounded-xl border border-edge bg-abyss pr-3 pl-9 text-sm text-bone placeholder:text-mist/50 outline-none focus:border-plum/60"
          />
        </div>

        {players.length === 0 ? (
          <div className="rounded-xl border border-dashed border-edge py-8 text-center">
            <Users className="mx-auto mb-2 h-6 w-6 text-mist" />
            <p className="text-sm text-mist">Share the link — players will appear here.</p>
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-mist">No players match that search.</p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {filtered.map((player) => (
              <PlayerCard
                key={player.playerId}
                player={player}
                revealEnabled={false}
                role={rolesVisible ? roles?.[player.playerId] ?? null : null}
                removing={removingId === player.playerId}
                onRemove={lobby ? () => removePlayer(player) : undefined}
              />
            ))}
          </div>
        )}
      </Panel>

      {removedPlayers.length > 0 ? (
        <Panel className="mb-5 border-blood/30">
          <div className="mb-3 flex items-center justify-between">
            <SectionTitle>Removed Players · {removedPlayers.length}</SectionTitle>
          </div>
          <div className="space-y-2.5">
            {removedPlayers.map((player) => (
              <div
                key={player.playerId}
                className="flex items-center gap-3 rounded-xl border border-edge bg-abyss/60 p-3"
              >
                {player.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={player.photoUrl}
                    alt={player.displayName}
                    className="h-10 w-10 shrink-0 rounded-xl border border-white/10 object-cover opacity-70 grayscale"
                  />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-raised text-sm font-bold text-mist">
                    {player.displayName.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-mist">
                    {player.displayName}
                  </p>
                  <p className="font-mono text-[11px] tracking-wider text-mist/70">
                    {player.playerId}
                  </p>
                </div>
                {lobby ? (
                  <Button
                    variant="ghost"
                    disabled={removingId === player.playerId}
                    onClick={() => allowPlayer(player)}
                    className="shrink-0 border-plum/50 text-plum"
                  >
                    <UserCheck className="h-4 w-4" /> Allow
                  </Button>
                ) : (
                  <span className="shrink-0 text-[10px] tracking-widest text-mist/60 uppercase">
                    Locked
                  </span>
                )}
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-mist/70">
            Removed players can&apos;t rejoin until you allow them back.
          </p>
        </Panel>
      ) : null}

      {lobby ? (
        <Panel className="mb-5">
          <SectionTitle>Game Setup</SectionTitle>

          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <Field
              label="Game Name"
              value={gameName}
              onChange={(e) => setGameName(e.target.value.slice(0, 60))}
              maxLength={60}
            />
            <Field
              label="Max Players (0 = unlimited)"
              type="number"
              min={0}
              max={100}
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>

          <div className="mb-4 flex items-center justify-between rounded-xl border border-edge bg-abyss/60 px-3 py-3">
            <div>
              <p className="text-sm font-medium text-bone">Auto-fill Civilians</p>
              <p className="text-xs text-mist">Leftover slots become Civilians at start.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoFill}
              onClick={() => setAutoFill((v) => !v)}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                autoFill ? "bg-plum" : "bg-edge"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                  autoFill ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
          </div>

          <div className="mb-4 flex items-center justify-between rounded-xl border border-edge bg-abyss/60 px-3 py-3">
            <div>
              <p className="text-sm font-medium text-bone">Gallery Photo Option</p>
              <p className="text-xs text-mist">
                Show &quot;From Gallery&quot; next to &quot;Take Photo&quot; on the join screen.
                Turn off to allow camera photos only.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={allowGallery}
              onClick={() => setAllowGallery((v) => !v)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                allowGallery ? "bg-plum" : "bg-edge"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                  allowGallery ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
          </div>

          <RoleConfigEditor
            value={config}
            onChange={setConfig}
            playerCount={players.length}
            autoFill={autoFill}
          />

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button variant="ghost" onClick={saveSettings} disabled={busy} className="sm:w-1/2">
              Save Settings
            </Button>
            <Button onClick={startGame} disabled={busy || players.length < 2} className="sm:flex-1">
              <Play className="h-4 w-4" />
              {busy ? "Working…" : `Start Game (${players.length} players)`}
            </Button>
          </div>
          {players.length < 2 ? (
            <p className="mt-2 text-xs text-mist">At least 2 players are required to start.</p>
          ) : null}
        </Panel>
      ) : (
        <Panel className="mb-5">
          <SectionTitle>Round Controls</SectionTitle>
          <p className="mb-3 text-sm text-mist">
            {game.status === "started"
              ? "Roles are assigned. Players reveal their own roles privately."
              : "This game has ended."}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {game.status === "started" ? (
              <>
                <Button
                  variant={rolesVisible ? "danger" : "ghost"}
                  onClick={toggleRoles}
                  className={rolesVisible ? "" : "border-plum/50 text-plum"}
                >
                  {rolesVisible ? (
                    <>
                      <EyeOff className="h-4 w-4" /> Hide Roles
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4" /> Show Roles
                    </>
                  )}
                </Button>
                <Button variant="ghost" onClick={() => runReset("complete")} disabled={busy}>
                  <Flag className="h-4 w-4" /> End Game
                </Button>
              </>
            ) : null}
            <Button
              onClick={() => runReset("reset")}
              disabled={busy}
              className={game.status === "started" ? "sm:flex-1" : ""}
            >
              <RefreshCw className="h-4 w-4" /> New Round
            </Button>
          </div>
          {rolesError ? <p className="mt-2 text-xs text-blood">{rolesError}</p> : null}
        </Panel>
      )}

      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-4"
          >
            <span className="max-w-[90vw] rounded-full border border-edge bg-raised px-4 py-2.5 text-center text-sm font-medium text-bone shadow-2xl">
              {toast}
            </span>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
