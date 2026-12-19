import { connectDB } from "@/lib/db";
import { generatePlayerId, generateToken, hashToken } from "@/lib/auth";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { randomDefaultName } from "@/lib/names";
import { Game, Player } from "@/lib/models";
import { apiError, errorMessage, json } from "@/lib/client";
import type { JoinGameResponse } from "@/lib/types";

type Ctx = { params: Promise<{ gameId: string }> };

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request, ctx: Ctx): Promise<Response> {
  try {
    const { gameId } = await ctx.params;

    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      return apiError("Photo is required.");
    }

    const form = await request.formData();
    const photo = form.get("photo");
    if (!photo || typeof photo === "string" || photo.size === 0) {
      return apiError("Take or choose a photo to join.");
    }
    if (photo.size > MAX_PHOTO_BYTES) {
      return apiError("Photo is too large.");
    }
    if (!photo.type.startsWith("image/")) {
      return apiError("Only image files are allowed.");
    }

    await connectDB();

    const game = await Game.findOne({ gameId });
    if (!game) return apiError("Game not found.", 404);
    if (game.status !== "lobby") return apiError("This game has already started.");
    if (game.maxPlayers > 0 && game.playerIds.length >= game.maxPlayers) {
      return apiError("This game is full.");
    }

    const uploaded = await uploadToCloudinary(photo);

    const accessToken = generateToken();
    const playerId = generatePlayerId();

    const player = await Player.create({
      gameId: game.gameId,
      playerId,
      displayName: randomDefaultName(),
      accessTokenHash: hashToken(accessToken),
      photoUrl: uploaded.url,
      removed: false,
      assignedRole: null,
    });

    game.playerIds.push(player.playerId);
    await game.save();

    const response: JoinGameResponse = {
      gameId: game.gameId,
      playerId: player.playerId,
      displayName: player.displayName,
      accessToken,
      photoUrl: player.photoUrl,
    };
    return json(response, 201);
  } catch (err) {
    return apiError(errorMessage(err), 500);
  }
}
