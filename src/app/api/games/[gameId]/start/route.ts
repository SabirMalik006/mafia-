import { connectDB } from "@/lib/db";
import { bearerToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import {
  buildRolePool,
  normalizeRoleConfig,
  totalRoleCount,
  validateRoleConfiguration,
} from "@/lib/roles";
import { secureShuffle } from "@/lib/shuffle";
import { apiError, errorMessage, json } from "@/lib/client";
import type { RoleConfig } from "@/lib/types";

type Ctx = { params: Promise<{ gameId: string }> };

type StartBody = {
  roleConfiguration?: RoleConfig[];
  autoFillCivilians?: boolean;
};

export async function POST(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;
    const token = bearerToken(request);
    if (!token) return apiError("Unauthorized.", 401);

    await connectDB();

    const hashed = hashToken(token);
    const game = await Game.findOne({ gameId });
    if (!game) return apiError("Game not found.", 404);
    if (game.hostTokenHash !== hashed) return apiError("Unauthorized.", 401);
    if (game.status !== "lobby") return apiError("This game has already started.");

    const players = await Player.find({ gameId, removed: { $ne: true } }).sort({
      joinedAt: 1,
    });
    if (players.length < 2) return apiError("At least 2 players are required to start.");
    if (game.maxPlayers > 0 && players.length > game.maxPlayers) {
      return apiError("More players joined than the maximum allowed.");
    }

    const body = (await request.json().catch(() => ({}))) as StartBody;
    const config = normalizeRoleConfig(
      Array.isArray(body.roleConfiguration) ? body.roleConfiguration : game.roleConfiguration
    );
    const autoFill =
      typeof body.autoFillCivilians === "boolean"
        ? body.autoFillCivilians
        : game.autoFillCivilians;

    const validationError = validateRoleConfiguration(config, players.length, autoFill);
    if (validationError) return apiError(validationError);

    const pool = secureShuffle(buildRolePool(config, players.length, autoFill));
    if (pool.length !== players.length) {
      return apiError("Role pool does not match the player count.");
    }

    const now = new Date();
    await Player.bulkWrite(
      players.map((player, index) => ({
        updateOne: {
          filter: { _id: player._id },
          update: { $set: { assignedRole: pool[index] } },
        },
      })),
      { ordered: false }
    );

    game.roleConfiguration = config;
    game.autoFillCivilians = autoFill;
    game.status = "started";
    game.startedAt = now;
    await game.save();

    return json({
      ok: true,
      status: game.status,
      playerCount: players.length,
      configuredRoles: totalRoleCount(config),
    });
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
