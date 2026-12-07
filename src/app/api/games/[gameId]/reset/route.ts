import { connectDB } from "@/lib/db";
import { bearerToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";

type Ctx = { params: Promise<{ gameId: string }> };

type ResetBody = {
  action?: "reset" | "complete";
};

export async function POST(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;
    const token = bearerToken(request);
    if (!token) return apiError("Unauthorized.", 401);

    const body = (await request.json().catch(() => ({}))) as ResetBody;
    const action = body.action === "complete" ? "complete" : "reset";

    await connectDB();

    const hashed = hashToken(token);
    const game = await Game.findOne({ gameId });
    if (!game) return apiError("Game not found.", 404);
    if (game.hostTokenHash !== hashed) return apiError("Unauthorized.", 401);

    if (action === "complete") {
      game.status = "completed";
      await game.save();
      return json({ ok: true, status: game.status });
    }

    await Player.updateMany({ gameId }, { $set: { assignedRole: null } });
    game.status = "lobby";
    game.startedAt = null;
    await game.save();

    return json({ ok: true, status: game.status });
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
