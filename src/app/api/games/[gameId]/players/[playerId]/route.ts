import { connectDB } from "@/lib/db";
import { bearerToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";

type Ctx = { params: Promise<{ gameId: string; playerId: string }> };

export async function PATCH(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId, playerId } = await ctx.params;
    const token = bearerToken(request);
    if (!token) return apiError("Unauthorized.", 401);

    const body = (await request.json().catch(() => ({}))) as { displayName?: string };
    const displayName = (body.displayName ?? "").trim().slice(0, 24);
    if (displayName.length < 2) return apiError("Display name must be at least 2 characters.");

    await connectDB();

    const hashed = hashToken(token);
    const player = await Player.findOne({ gameId, playerId });
    if (!player) return apiError("Player not found.", 404);
    if (player.accessTokenHash !== hashed) return apiError("Unauthorized.", 401);

    player.displayName = displayName;
    await player.save();

    return json({ playerId: player.playerId, displayName: player.displayName });
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}

export async function DELETE(request: Request, ctx: Ctx): Promise<Response> {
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

    const removed = await Player.findOneAndUpdate(
      { gameId, playerId, removed: false },
      { $set: { removed: true, removedAt: new Date() } }
    );
    if (!removed) return apiError("Player not found.", 404);

    game.playerIds = game.playerIds.filter((id) => id !== playerId);
    await game.save();

    return json({ ok: true });
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
