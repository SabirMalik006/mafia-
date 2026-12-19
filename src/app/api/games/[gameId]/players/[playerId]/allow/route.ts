import { connectDB } from "@/lib/db";
import { bearerToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";

type Ctx = { params: Promise<{ gameId: string; playerId: string }> };

export async function POST(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId, playerId } = await ctx.params;
    const token = bearerToken(request);
    if (!token) return apiError("Unauthorized.", 401);

    await connectDB();

    const hashed = hashToken(token);
    const game = await Game.findOne({ gameId });
    if (!game) return apiError("Game not found.", 404);
    if (game.hostTokenHash !== hashed) return apiError("Unauthorized.", 401);
    if (game.status !== "lobby") return apiError("The player list is locked.");

    const player = await Player.findOne({ gameId, playerId, removed: true });
    if (!player) return apiError("Removed player not found.", 404);

    if (game.maxPlayers > 0 && game.playerIds.length >= game.maxPlayers) {
      return apiError("The game is full — free a slot first.");
    }

    player.removed = false;
    player.removedAt = null;
    await player.save();

    if (!game.playerIds.includes(playerId)) {
      game.playerIds.push(playerId);
      await game.save();
    }

    return json({ ok: true, playerId: player.playerId });
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
