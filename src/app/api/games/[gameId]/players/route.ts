import { connectDB } from "@/lib/db";
import { bearerToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";
import type { PlayerSummary, RemovedPlayer } from "@/lib/types";

type Ctx = { params: Promise<{ gameId: string }> };

async function authorize(
  gameId: string,
  request: Request
): Promise<{ role: "host" | "player"; playerId: string | null } | null> {
  const token = bearerToken(request);
  if (!token) return null;

  const hashed = hashToken(token);
  const game = await Game.findOne({ gameId }).lean();
  if (!game) return null;
  if (game.hostTokenHash === hashed) return { role: "host", playerId: null };

  const player = await Player.findOne({ gameId, accessTokenHash: hashed }).lean();
  if (!player) return null;
  return { role: "player", playerId: player.playerId };
}

export async function GET(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;
    await connectDB();

    const auth = await authorize(gameId, request);
    if (!auth) return apiError("Unauthorized.", 401);

    if (auth.role === "player" && auth.playerId) {
      const me = await Player.findOne({ gameId, playerId: auth.playerId }).lean();
      if (me?.removed) return apiError("You were removed from this game.", 403);
    }

    const [active, removed] = await Promise.all([
      Player.find({ gameId, removed: false })
        .sort({ joinedAt: 1 })
        .select({ playerId: 1, displayName: 1, photoUrl: 1, joinedAt: 1 })
        .lean(),
      auth.role === "host"
        ? Player.find({ gameId, removed: true })
            .sort({ removedAt: -1 })
            .select({ playerId: 1, displayName: 1, photoUrl: 1, removedAt: 1 })
            .lean()
        : Promise.resolve([]),
    ]);

    const players: PlayerSummary[] = active.map((player) => ({
      playerId: player.playerId,
      displayName: player.displayName,
      photoUrl: player.photoUrl ?? "",
      joinedAt: new Date(player.joinedAt).toISOString(),
    }));

    const removedPlayers: RemovedPlayer[] = removed.map((player) => ({
      playerId: player.playerId,
      displayName: player.displayName,
      photoUrl: player.photoUrl ?? "",
      removedAt: player.removedAt ? new Date(player.removedAt).toISOString() : null,
    }));

    if (auth.role === "host") {
      return json({ players, removed: removedPlayers, me: null });
    }

    const me = players.find((player) => player.playerId === auth.playerId) ?? null;
    return json({ players, removed: [], me });
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
