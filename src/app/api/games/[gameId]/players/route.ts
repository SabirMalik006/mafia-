import { connectDB } from "@/lib/db";
import { bearerToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";
import type { PlayerSummary } from "@/lib/types";

type Ctx = { params: Promise<{ gameId: string }> };

async function authorize(gameId: string, request: Request): Promise<string | "host" | null> {
  const token = bearerToken(request);
  if (!token) return null;

  const hashed = hashToken(token);
  const game = await Game.findOne({ gameId }).lean();
  if (!game) return null;
  if (game.hostTokenHash === hashed) return "host";

  const player = await Player.findOne({ gameId, accessTokenHash: hashed }).lean();
  if (!player) return null;
  return player.playerId;
}

export async function GET(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;
    await connectDB();

    const role = await authorize(gameId, request);
    if (!role) return apiError("Unauthorized.", 401);

    const players = await Player.find({ gameId })
      .sort({ joinedAt: 1 })
      .select({ playerId: 1, displayName: 1, joinedAt: 1 })
      .lean();

    const list: PlayerSummary[] = players.map((player) => ({
      playerId: player.playerId,
      displayName: player.displayName,
      joinedAt: new Date(player.joinedAt).toISOString(),
    }));

    if (role === "host") {
      return json({ players: list, me: null });
    }

    const me = list.find((player) => player.playerId === role) ?? null;
    return json({ players: list, me });
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
