"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Eye, Link2, Moon, ShieldCheck, Sparkles, Users } from "lucide-react";

const STEPS = [
  {
    icon: Link2,
    title: "Create & Share",
    text: "Start a game, configure the roles, and send one link to the group chat.",
  },
  {
    icon: Users,
    title: "Everyone Joins",
    text: "Each player opens the link, picks a name, and gets a private identity.",
  },
  {
    icon: Eye,
    title: "Reveal Privately",
    text: "When the game starts, tap your own card to reveal your secret role.",
  },
];

export default function Hero() {
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-plum/25 blur-[120px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-40 -right-24 h-72 w-72 rounded-full bg-blood/20 blur-[100px]"
      />

      <main className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-5 pt-16 pb-16 text-center sm:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center"
        >
          <span className="glass mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-semibold tracking-[0.22em] text-mist uppercase">
            <Sparkles className="h-3.5 w-3.5 text-plum" /> Social deduction, simplified
          </span>

          <h1 className="font-display text-gradient text-4xl leading-[1.08] font-bold sm:text-6xl">
            Trust No One.
            <br />
            Reveal Your Role.
            <br />
            Survive The Night.
          </h1>

          <p className="mt-6 max-w-lg text-sm leading-relaxed text-mist sm:text-base">
            A premium, lightweight Mafia party game for friends in the same room. One link.
            Secret roles. No sign-ups, no apps — just play.
          </p>

          <div className="mt-9 flex w-full max-w-sm flex-col gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:justify-center">
            <Link
              href="/create"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-plum to-plum-deep px-8 text-sm font-semibold text-white shadow-[0_12px_32px_-14px_rgba(139,92,246,0.9)] transition-all hover:brightness-110 active:scale-[0.98]"
            >
              Create Game <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/join"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-edge px-8 text-sm font-semibold text-mist transition-all hover:border-plum/60 hover:text-bone active:scale-[0.98]"
            >
              Join Game
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="mt-16 w-full sm:mt-24"
        >
          <h2 className="mb-5 text-center text-xs font-semibold tracking-[0.24em] text-mist uppercase">
            How it works
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <div
                key={step.title}
                className="glass sheen group relative rounded-3xl p-6 text-center transition-all duration-300 hover:-translate-y-1 hover:border-plum/50 hover:shadow-[0_24px_48px_-28px_rgba(139,92,246,0.8)]"
              >
                <span
                  aria-hidden
                  className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-plum/60 to-transparent"
                />
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-plum/40 to-blood/30 text-plum ring-1 ring-white/10 transition-transform duration-300 group-hover:scale-105">
                  <step.icon className="h-8 w-8" strokeWidth={1.8} />
                </div>
                <span className="font-mono text-[11px] tracking-[0.25em] text-plum/80">
                  0{index + 1}
                </span>
                <h3 className="font-display mt-1.5 text-base font-bold text-bone sm:text-lg">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-mist">{step.text}</p>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-14 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] tracking-wider text-mist/70 uppercase"
        >
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-plum" /> Roles stay private
          </span>
          <span className="flex items-center gap-1.5">
            <Moon className="h-3.5 w-3.5 text-blood" /> No accounts needed
          </span>
        </motion.div>
      </main>

      <footer className="relative border-t border-edge/60 py-5 text-center text-[11px] tracking-wider text-mist/60 uppercase">
        Mafia Party Game · Built for friends
      </footer>
    </div>
  );
}
