import { Schema, models, model, type Model } from "mongoose";
import type { AssignedRole, GameStatus, RoleConfig } from "./types";

export type GameDoc = {
  gameId: string;
  name: string;
  hostName: string;
  hostTokenHash: string;
  playerIds: string[];
  roleConfiguration: RoleConfig[];
  autoFillCivilians: boolean;
  maxPlayers: number;
  allowGalleryUpload: boolean;
  status: GameStatus;
  createdAt: Date;
  startedAt: Date | null;
};

export type PlayerDoc = {
  gameId: string;
  playerId: string;
  displayName: string;
  accessTokenHash: string;
  photoUrl: string;
  removed: boolean;
  removedAt: Date | null;
  assignedRole: AssignedRole | null;
  joinedAt: Date;
};

const RoleConfigSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    count: { type: Number, required: true, min: 0 },
    team: { type: String, enum: ["mafia", "town", "neutral"], required: true },
    description: { type: String, default: "" },
    ability: { type: String, default: "" },
  },
  { _id: false }
);

const AssignedRoleSchema = new Schema(
  {
    name: { type: String, required: true },
    team: { type: String, enum: ["mafia", "town", "neutral"], required: true },
    description: { type: String, default: "" },
    ability: { type: String, default: "" },
  },
  { _id: false }
);

const GameSchema = new Schema<GameDoc>({
  gameId: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  hostName: { type: String, required: true, trim: true },
  hostTokenHash: { type: String, required: true, index: true },
  playerIds: { type: [String], default: [] },
  roleConfiguration: { type: [RoleConfigSchema], default: [] },
  autoFillCivilians: { type: Boolean, default: true },
  maxPlayers: { type: Number, default: 0, min: 0 },
  allowGalleryUpload: { type: Boolean, default: true },
  status: { type: String, enum: ["lobby", "started", "completed"], default: "lobby" },
  createdAt: { type: Date, default: Date.now },
  startedAt: { type: Date, default: null },
});

const PlayerSchema = new Schema<PlayerDoc>({
  gameId: { type: String, required: true, index: true },
  playerId: { type: String, required: true, unique: true, index: true },
  displayName: { type: String, required: true, trim: true },
  accessTokenHash: { type: String, required: true, index: true },
  photoUrl: { type: String, default: "" },
  removed: { type: Boolean, default: false, index: true },
  removedAt: { type: Date, default: null },
  assignedRole: { type: AssignedRoleSchema, default: null },
  joinedAt: { type: Date, default: Date.now },
});

PlayerSchema.index({ gameId: 1, joinedAt: 1 });

export const Game = (models.Game ?? model<GameDoc>("Game", GameSchema)) as Model<GameDoc>;
export const Player = (models.Player ?? model<PlayerDoc>("Player", PlayerSchema)) as Model<PlayerDoc>;
