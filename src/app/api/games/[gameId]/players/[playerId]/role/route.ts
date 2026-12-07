import { connectDB } from "@/lib/db";
import { bearerToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";
import type { RoleResponse } from "@/lib/types";

type Ctx = { params: Promise<{ gameId: string; playerId: string }> };

export async function GET(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId, playerId } = await ctx.params;
    const token = bearerToken(request);
    if (!token) return apiError("Unauthorized.", 401);

    await connectDB();

    const hashed = hashToken(token);
    const game = await Game.findOne({ gameId }).lean();
    if (!game) return apiError("Game not found.", 404);
    if (game.status === "lobby") return apiError("The game has not started yet.");

    const player = await Player.findOne({ gameId, playerId }).lean();
    if (!player) return apiError("Player not found.", 404);

    // A player token only unlocks its own role. Host tokens are rejected here too.
    if (player.accessTokenHash !== hashed) return apiError("Unauthorized.", 401);

    const response: RoleResponse = { role: player.assignedRole ?? null };
    return json(response);
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
