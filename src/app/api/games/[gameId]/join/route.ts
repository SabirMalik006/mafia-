import { connectDB } from "@/lib/db";
import { generatePlayerId, generateToken, hashToken } from "@/lib/auth";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";
import type { JoinGameResponse } from "@/lib/types";

type Ctx = { params: Promise<{ gameId: string }> };

type JoinBody = {
  displayName?: string;
};

export async function POST(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;
    const body = (await request.json().catch(() => ({}))) as JoinBody;
    const displayName = (body.displayName ?? "").trim().slice(0, 24);

    if (displayName.length < 2) return apiError("Display name must be at least 2 characters.");

    await connectDB();

    const game = await Game.findOne({ gameId });
    if (!game) return apiError("Game not found.", 404);
    if (game.status !== "lobby") return apiError("This game has already started.");
    if (game.maxPlayers > 0 && game.playerIds.length >= game.maxPlayers) {
      return apiError("This game is full.");
    }

    const accessToken = generateToken();
    const playerId = generatePlayerId();

    const player = await Player.create({
      gameId: game.gameId,
      playerId,
      displayName,
      accessTokenHash: hashToken(accessToken),
      assignedRole: null,
    });

    game.playerIds.push(player.playerId);
    await game.save();

    const response: JoinGameResponse = {
      gameId: game.gameId,
      playerId: player.playerId,
      displayName: player.displayName,
      accessToken,
    };
    return json(response, 201);
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
