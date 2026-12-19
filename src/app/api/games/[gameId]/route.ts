import { connectDB } from "@/lib/db";
import { bearerToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";
import type { HostGame, PublicGame, RoleConfig } from "@/lib/types";

type Ctx = { params: Promise<{ gameId: string }> };

function isRoleConfig(value: unknown): value is RoleConfig[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof (item as RoleConfig).name === "string" &&
        typeof (item as RoleConfig).count === "number" &&
        ["mafia", "town", "neutral"].includes((item as RoleConfig).team)
    )
  );
}

export async function GET(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;
    await connectDB();

    const game = await Game.findOne({ gameId }).lean();
    if (!game) return apiError("Game not found.", 404);

    const base: PublicGame = {
      gameId: game.gameId,
      name: game.name,
      status: game.status,
      playerCount: game.playerIds.length,
      maxPlayers: game.maxPlayers,
      allowGalleryUpload: game.allowGalleryUpload ?? true,
    };

    const token = bearerToken(request);
    if (token && hashToken(token) === game.hostTokenHash) {
      const hostGame: HostGame = {
        ...base,
        hostName: game.hostName,
        roleConfiguration: (game.roleConfiguration ?? []) as RoleConfig[],
        autoFillCivilians: game.autoFillCivilians,
      };
      return json(hostGame);
    }

    return json(base);
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}

type PatchBody = {
  name?: string;
  maxPlayers?: number;
  roleConfiguration?: RoleConfig[];
  autoFillCivilians?: boolean;
  allowGalleryUpload?: boolean;
};

export async function PATCH(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;
    const token = bearerToken(request);
    if (!token) return apiError("Unauthorized.", 401);

    await connectDB();

    const game = await Game.findOne({ gameId });
    if (!game) return apiError("Game not found.", 404);
    if (hashToken(token) !== game.hostTokenHash) return apiError("Unauthorized.", 401);
    if (game.status !== "lobby") return apiError("The game has already started.");

    const body = (await request.json().catch(() => ({}))) as PatchBody;
    const update: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim().slice(0, 60);
      if (!name) return apiError("Game name cannot be empty.");
      update.name = name;
    }
    if (body.maxPlayers !== undefined) {
      let maxPlayers = Number(body.maxPlayers);
      if (!Number.isFinite(maxPlayers) || maxPlayers < 0) maxPlayers = 0;
      if (maxPlayers > 0 && maxPlayers < 2) return apiError("Max players must be at least 2.");
      if (maxPlayers > 100) return apiError("Max players cannot exceed 100.");
      if (maxPlayers > 0 && maxPlayers < game.playerIds.length) {
        return apiError("Max players cannot be lower than the current player count.");
      }
      update.maxPlayers = maxPlayers;
    }
    if (body.roleConfiguration !== undefined) {
      if (!isRoleConfig(body.roleConfiguration)) return apiError("Invalid role configuration.");
      update.roleConfiguration = body.roleConfiguration;
    }
    if (body.autoFillCivilians !== undefined) {
      update.autoFillCivilians = Boolean(body.autoFillCivilians);
    }
    if (body.allowGalleryUpload !== undefined) {
      update.allowGalleryUpload = Boolean(body.allowGalleryUpload);
    }

    if (Object.keys(update).length === 0) return apiError("Nothing to update.");

    Object.assign(game, update);
    await game.save();

    const hostGame: HostGame = {
      gameId: game.gameId,
      name: game.name,
      status: game.status,
      playerCount: game.playerIds.length,
      maxPlayers: game.maxPlayers,
      allowGalleryUpload: game.allowGalleryUpload ?? true,
      hostName: game.hostName,
      roleConfiguration: game.roleConfiguration as RoleConfig[],
      autoFillCivilians: game.autoFillCivilians,
    };
    return json(hostGame);
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}

// Players are stored in their own collection; this keeps a light sanity list on the game doc.
export async function DELETE(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;
    const token = bearerToken(request);
    if (!token) return apiError("Unauthorized.", 401);

    await connectDB();

    const game = await Game.findOne({ gameId });
    if (!game) return apiError("Game not found.", 404);
    if (hashToken(token) !== game.hostTokenHash) return apiError("Unauthorized.", 401);

    await Player.deleteMany({ gameId });
    await game.deleteOne();

    return json({ ok: true });
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
