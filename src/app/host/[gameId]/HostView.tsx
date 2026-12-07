"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import type { HostGame } from "@/lib/types";
import { apiFetch, getHostToken, setHostToken } from "@/lib/client";
import HostDashboard from "@/components/HostDashboard";

type Props = {
  gameId: string;
  urlToken: string | null;
};

export default function HostView({ gameId, urlToken }: Props) {
  const [state, setState] = useState<"loading" | "ready" | "invalid">("loading");
  const [hostToken, setToken] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function resolve() {
      const existing = getHostToken(gameId);

      if (urlToken) {
        try {
          const data = await apiFetch<HostGame>(`/api/games/${gameId}`, { token: urlToken });
          if (!("hostName" in data)) throw new Error("Not a host link.");
          setHostToken(gameId, urlToken);
          window.history.replaceState(null, "", `/host/${gameId}`);
          if (!cancelled) {
            setToken(urlToken);
            setState("ready");
          }
        } catch (err) {
          console.error(err);
          if (!cancelled) setState(existing ? "ready" : "invalid");
          if (existing && !cancelled) setToken(existing);
        }
        return;
      }

      if (existing) {
        if (!cancelled) {
          setToken(existing);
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

  if (state === "invalid" || !hostToken) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-xl font-bold text-bone">Host access needed</h1>
        <p className="mt-2 text-sm text-mist">
          Open this page from the device where you created the game, or use your private host
          link.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border border-edge px-5 text-sm font-semibold text-plum transition-colors hover:border-plum/60"
        >
          <ArrowLeft className="h-4 w-4" /> Back home
        </Link>
      </div>
    );
  }

  return <HostDashboard gameId={gameId} hostToken={hostToken} />;
}
