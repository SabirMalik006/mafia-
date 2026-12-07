"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EyeOff } from "lucide-react";
import type { AssignedRole, Team } from "@/lib/types";
import { apiFetch } from "@/lib/client";
import { Button } from "./ui";
import RoleLogo from "./RoleLogos";

const TEAM_META: Record<
  Team,
  { label: string; className: string; ring: string; pill: string; glow: string }
> = {
  mafia: {
    label: "Mafia Team",
    className: "text-blood",
    ring: "ring-blood/50",
    pill: "border-blood/50 bg-blood/10 text-blood",
    glow: "from-blood/40",
  },
  town: {
    label: "Town Team",
    className: "text-plum",
    ring: "ring-plum/50",
    pill: "border-plum/50 bg-plum/10 text-plum",
    glow: "from-plum/40",
  },
  neutral: {
    label: "Neutral Team",
    className: "text-amber-400",
    ring: "ring-amber-400/50",
    pill: "border-amber-400/50 bg-amber-400/10 text-amber-400",
    glow: "from-amber-400/40",
  },
};

type Props = {
  open: boolean;
  gameId: string;
  playerId: string;
  token: string;
  playerName: string;
  onClose: () => void;
};

export default function RevealRoleModal({ open, gameId, playerId, token, playerName, onClose }: Props) {
  const [role, setRole] = useState<AssignedRole | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setRole(null);
      setRevealed(false);
      setError(null);
      setLoading(false);
    }
  }, [open]);

  async function reveal() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ role: AssignedRole | null }>(
        `/api/games/${gameId}/players/${playerId}/role`,
        { token }
      );
      setRole(data.role);
      setRevealed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reveal your role.");
    } finally {
      setLoading(false);
    }
  }

  const meta = role ? TEAM_META[role.team] : TEAM_META.town;

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm"
          >
            <div
              className={`glass rounded-3xl p-6 text-center ring-1 ${
                revealed && role ? meta.ring : "ring-white/10"
              }`}
            >
              <p className="text-[11px] font-semibold tracking-[0.2em] text-mist uppercase">
                {playerName}&rsquo;s Secret Role
              </p>

              {loading ? (
                <div className="flex h-56 flex-col items-center justify-center gap-3">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1.1, ease: "linear" }}
                    className="h-10 w-10 rounded-full border-2 border-plum/30 border-t-plum"
                  />
                  <p className="text-xs text-mist">Decrypting identity&hellip;</p>
                </div>
              ) : error ? (
                <div className="flex h-56 flex-col items-center justify-center gap-4">
                  <p className="text-sm text-blood">{error}</p>
                  <Button variant="ghost" onClick={onClose}>
                    Close
                  </Button>
                </div>
              ) : !revealed || !role ? (
                <div className="flex h-56 flex-col items-center justify-center gap-5">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={reveal}
                    className="flex h-32 w-32 flex-col items-center justify-center gap-2 rounded-2xl border border-plum/40 bg-gradient-to-br from-plum/25 to-blood/20 shadow-[0_16px_48px_-24px_rgba(139,92,246,0.9)]"
                  >
                    <span className="text-5xl leading-none">🎭</span>
                    <span className="text-[11px] font-bold tracking-widest text-mist uppercase">
                      Hidden
                    </span>
                  </motion.button>
                  <Button onClick={reveal} className="w-full">
                    Reveal My Role
                  </Button>
                  <p className="text-[11px] text-mist/70">
                    Only you can see this. Nobody else.
                  </p>
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, rotateY: 90 }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col items-center gap-3 py-2"
                >
                  <motion.span
                    initial={{ scale: 0.4, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.15 }}
                    className={`relative flex h-28 w-28 items-center justify-center rounded-3xl bg-gradient-to-br ${meta.glow} to-transparent ring-1 ${meta.ring} shadow-[0_20px_60px_-30px_rgba(0,0,0,0.9)]`}
                  >
                    <span
                      aria-hidden
                      className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${meta.glow} to-transparent opacity-40 blur-xl`}
                    />
                    <RoleLogo role={role} className="relative h-24 w-24 drop-shadow-lg" />
                  </motion.span>

                  <div className="flex flex-col items-center gap-2">
                    <h3 className="font-display text-3xl font-bold text-bone">{role.name}</h3>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-bold tracking-[0.18em] uppercase ${meta.pill}`}
                    >
                      {meta.label}
                    </span>
                  </div>

                  <p className="rounded-xl border border-edge bg-abyss/70 px-4 py-3 text-sm leading-relaxed text-mist">
                    {role.description}
                  </p>

                  {role.ability && role.ability !== "None" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-edge bg-raised px-3.5 py-1.5 text-[11px] font-semibold tracking-wider text-bone uppercase">
                      ⚡ Ability · {role.ability}
                    </span>
                  ) : null}

                  <Button variant="ghost" onClick={() => setRevealed(false)} className="mt-2 w-full">
                    <EyeOff className="h-4 w-4" /> Hide Role
                  </Button>
                </motion.div>
              )}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
