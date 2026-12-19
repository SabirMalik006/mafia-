import { connectDB } from "@/lib/db";
import { bearerToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";
import type { AssignedRole } from "@/lib/types";

type Ctx = { params: Promise<{ gameId: string }> };

type RoleEntry = {
  playerId: string;
  displayName: string;
  role: AssignedRole | null;
};

export async function GET(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;
    const token = bearerToken(request);
    if (!token) return apiError("Unauthorized.", 401);

    await connectDB();

    const hashed = hashToken(token);
    const game = await Game.findOne({ gameId }).lean();
    if (!game) return apiError("Game not found.", 404);
    if (game.hostTokenHash !== hashed) return apiError("Unauthorized.", 401);
    if (game.status === "lobby") return apiError("The game has not started yet.");

    const players = await Player.find({ gameId, removed: { $ne: true } })
      .sort({ joinedAt: 1 })
      .select({ playerId: 1, displayName: 1, assignedRole: 1 })
      .lean();

    const roles: RoleEntry[] = players.map((player) => ({
      playerId: player.playerId,
      displayName: player.displayName,
      role: player.assignedRole ?? null,
    }));

    return json({ roles });
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
