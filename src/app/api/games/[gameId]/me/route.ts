import { connectDB } from "@/lib/db";
import { bearerToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";
import type { MeResponse } from "@/lib/types";

type Ctx = { params: Promise<{ gameId: string }> };

export async function GET(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;
    const token = bearerToken(request);
    if (!token) return apiError("Unauthorized.", 401);

    await connectDB();

    const hashed = hashToken(token);
    const game = await Game.findOne({ gameId }).lean();
    if (!game) return apiError("Game not found.", 404);

    const player = await Player.findOne({ gameId, accessTokenHash: hashed }).lean();
    if (!player) return apiError("Unauthorized.", 401);

    const response: MeResponse = {
      status: player.removed ? "removed" : "active",
      playerId: player.playerId,
      displayName: player.displayName,
      photoUrl: player.photoUrl ?? "",
      gameStatus: game.status,
    };
    return json(response);
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
