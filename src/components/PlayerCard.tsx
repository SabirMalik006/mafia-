"use client";

import { motion } from "framer-motion";
import { Crown, Lock, X } from "lucide-react";
import type { AssignedRole, PlayerSummary, Team } from "@/lib/types";
import { avatarGradient, initialsOf } from "@/lib/client";
import RoleLogo from "./RoleLogos";

const TEAM_CHIP: Record<Team, string> = {
  mafia: "border-blood/60 bg-blood/15 text-blood",
  town: "border-plum/60 bg-plum/15 text-plum",
  neutral: "border-amber-500/60 bg-amber-500/15 text-amber-400",
};

type Props = {
  player: PlayerSummary;
  isMe?: boolean;
  isHost?: boolean;
  revealEnabled?: boolean;
  role?: AssignedRole | null;
  onReveal?: () => void;
  onRemove?: () => void;
  removing?: boolean;
};

export default function PlayerCard({
  player,
  isMe,
  isHost,
  revealEnabled,
  role,
  onReveal,
  onRemove,
  removing,
}: Props) {
  const interactive = Boolean(isMe && revealEnabled && onReveal);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="relative"
    >
      <button
        type="button"
        onClick={onReveal}
        aria-disabled={!interactive}
        className={`glass sheen w-full rounded-2xl p-3.5 text-left transition-all duration-200 ${
          onReveal
            ? "cursor-pointer hover:border-plum/60 hover:-translate-y-0.5 active:scale-[0.99]"
            : "cursor-default"
        } ${isMe ? "border-plum/50 shadow-[0_0_0_1px_rgba(139,92,246,0.25),0_12px_32px_-20px_rgba(139,92,246,0.9)]" : ""}`}
      >
        <div className="flex items-center gap-3">
          {player.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={player.photoUrl}
              alt={player.displayName}
              className="h-11 w-11 shrink-0 rounded-xl border border-white/10 object-cover"
            />
          ) : (
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-sm font-bold text-white ${avatarGradient(
                player.playerId
              )}`}
            >
              {initialsOf(player.displayName)}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-semibold text-bone">
                {player.displayName}
              </p>
              {isMe ? (
                <span className="rounded-full border border-plum/50 bg-plum/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-plum uppercase">
                  You
                </span>
              ) : null}
              {isHost ? <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" /> : null}
            </div>
            <p className="mt-0.5 font-mono text-[11px] tracking-wider text-mist">
              {player.playerId}
            </p>
          </div>

          {interactive ? (
            <span className="flex items-center gap-1 rounded-lg border border-edge px-2 py-1.5 text-[10px] font-semibold tracking-wider text-mist uppercase">
              <Lock className="h-3 w-3" /> Reveal
            </span>
          ) : null}
        </div>

        {role ? (
          <div
            className={`mt-2.5 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 ${TEAM_CHIP[role.team] ?? TEAM_CHIP.town}`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <RoleLogo role={role} className="h-5 w-5 shrink-0" />
              <span className="truncate text-[11px] font-bold tracking-wider uppercase">
                {role.name}
              </span>
            </span>
            <span className="shrink-0 text-[9px] font-semibold tracking-widest opacity-80 uppercase">
              {role.team}
            </span>
          </div>
        ) : null}
      </button>

      {onRemove ? (
        <button
          type="button"
          aria-label={`Remove ${player.displayName}`}
          disabled={removing}
          onClick={onRemove}
          className="absolute -top-2 -right-2 rounded-full border border-edge bg-abyss p-1.5 text-mist transition-colors hover:border-blood/60 hover:text-blood disabled:opacity-40"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </motion.div>
  );
}
