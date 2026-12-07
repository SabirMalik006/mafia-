import { connectDB } from "@/lib/db";
import { generateGameId, generateToken, hashToken } from "@/lib/auth";
import { Game } from "@/lib/models";
import { DEFAULT_ROLE_CONFIGURATION } from "@/lib/roles";
import { apiError, errorMessage, json } from "@/lib/client";
import type { CreateGameResponse } from "@/lib/types";

type CreateBody = {
  name?: string;
  hostName?: string;
  maxPlayers?: number;
  roleConfiguration?: unknown;
  autoFillCivilians?: boolean;
};

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as CreateBody;
    const name = (body.name ?? "").trim().slice(0, 60);
    const hostName = (body.hostName ?? "").trim().slice(0, 40);

    if (!name) return apiError("Game name is required.");
    if (!hostName) return apiError("Host name is required.");

    let maxPlayers = Number(body.maxPlayers ?? 0);
    if (!Number.isFinite(maxPlayers) || maxPlayers < 0) maxPlayers = 0;
    if (maxPlayers > 0 && maxPlayers < 2) return apiError("Max players must be at least 2.");
    if (maxPlayers > 100) return apiError("Max players cannot exceed 100.");

    await connectDB();

    const hostToken = generateToken();
    const game = await Game.create({
      gameId: generateGameId(),
      name,
      hostName,
      hostTokenHash: hashToken(hostToken),
      playerIds: [],
      roleConfiguration: DEFAULT_ROLE_CONFIGURATION,
      autoFillCivilians: body.autoFillCivilians ?? true,
      maxPlayers,
      status: "lobby",
    });

    const response: CreateGameResponse = { gameId: game.gameId, hostToken };
    return json(response, 201);
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
