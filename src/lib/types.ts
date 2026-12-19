export type Team = "mafia" | "town" | "neutral";

export type GameStatus = "lobby" | "started" | "completed";

export type RoleConfig = {
  name: string;
  count: number;
  team: Team;
  description: string;
  ability: string;
};

export type AssignedRole = {
  name: string;
  team: Team;
  description: string;
  ability: string;
};

export type PlayerSummary = {
  playerId: string;
  displayName: string;
  photoUrl: string;
  joinedAt: string;
};

export type RemovedPlayer = {
  playerId: string;
  displayName: string;
  photoUrl: string;
  removedAt: string | null;
};

export type MeResponse = {
  status: "active" | "removed";
  playerId: string;
  displayName: string;
  photoUrl: string;
  gameStatus: GameStatus;
};

export type PublicGame = {
  gameId: string;
  name: string;
  status: GameStatus;
  playerCount: number;
  maxPlayers: number;
  allowGalleryUpload: boolean;
};

export type HostGame = PublicGame & {
  hostName: string;
  roleConfiguration: RoleConfig[];
  autoFillCivilians: boolean;
};

export type CreateGameResponse = {
  gameId: string;
  hostToken: string;
};

export type JoinGameResponse = {
  gameId: string;
  playerId: string;
  displayName: string;
  accessToken: string;
  photoUrl?: string;
};

export type RoleResponse = {
  role: AssignedRole | null;
};

export type ApiError = {
  error: string;
};
