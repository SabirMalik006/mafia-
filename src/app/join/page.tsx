"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { Button, Field, Panel } from "@/components/ui";

export default function JoinPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const raw = code.trim();
    const fromUrl = raw.match(/\/game\/([a-z0-9]{4,16})/i)?.[1];
    const trimmed = (fromUrl ?? raw).toLowerCase();
    if (!/^[a-z0-9]{4,16}$/.test(trimmed)) {
      setError("Enter a valid game code or paste the full link.");
      return;
    }
    setBusy(true);
    setError(null);
    router.push(`/game/${trimmed}`);
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-20 pt-6">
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
        <h1 className="font-display text-2xl font-bold text-bone sm:text-3xl">Join a Game</h1>
        <p className="mt-1.5 mb-6 text-sm text-mist">
          Paste the game link or enter the code your host shared.
        </p>

        <Panel>
          <form onSubmit={submit} className="space-y-4">
            <Field
              label="Game Code or Link"
              placeholder="abc12345"
              value={code}
              onChange={(e) => setCode(e.target.value.slice(0, 200))}
              autoFocus
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            {error ? <p className="text-sm text-blood">{error}</p> : null}
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Continue <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </Panel>
      </motion.div>
    </div>
  );
}
