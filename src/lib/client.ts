export function errorMessage(err: unknown, fallback = "Something went wrong."): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

export function apiError(error: string, status = 400): Response {
  return Response.json({ error }, { status });
}

export const CLIENT_HEADERS = { "content-type": "application/json" };

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
};

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, token } = options;
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const response = await fetch(path, {
    method,
    headers: {
      ...(isForm ? {} : { "content-type": "application/json" }),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data?.error || "Request failed.");
  }
  return data;
}

const HOST_PREFIX = "mafia:host:";
const PLAYER_PREFIX = "mafia:player:";

export type StoredPlayer = {
  token: string;
  playerId: string;
  displayName: string;
  photoUrl?: string;
};

export function getHostToken(gameId: string): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(HOST_PREFIX + gameId);
}

export function setHostToken(gameId: string, token: string): void {
  localStorage.setItem(HOST_PREFIX + gameId, token);
}

export function getPlayer(gameId: string): StoredPlayer | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(PLAYER_PREFIX + gameId);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredPlayer;
    if (parsed?.token && parsed?.playerId) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function setPlayer(gameId: string, player: StoredPlayer): void {
  localStorage.setItem(PLAYER_PREFIX + gameId, JSON.stringify(player));
}

export function clearPlayer(gameId: string): void {
  localStorage.removeItem(PLAYER_PREFIX + gameId);
}

export function getPlayerToken(gameId: string): string | null {
  return getPlayer(gameId)?.token ?? null;
}

export function randomDefaultName(): string {
  const first = ["Shadow", "Silent", "Dark", "Mystery", "Crimson", "Velvet", "Night", "Ghost", "Iron", "Rogue"];
  const second = ["Wolf", "Fox", "Knight", "Player", "Raven", "Specter", "Viper", "Mask", "Crow", "Phantom"];
  const a = first[Math.floor(Math.random() * first.length)];
  const b = second[Math.floor(Math.random() * second.length)];
  return `${a}${b}`;
}

export type CompressedPhoto = {
  dataUrl: string;
  blob: Blob;
};

export async function compressImage(
  file: File | Blob,
  max = 720,
  quality = 0.85
): Promise<CompressedPhoto> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Could not read the photo."));
      img.src = objectUrl;
    });

    const scale = Math.min(1, max / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not supported.");
    ctx.drawImage(image, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Could not process the photo."))),
        "image/jpeg",
        quality
      );
    });
    return { dataUrl, blob };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function initialsOf(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return trimmed.slice(0, 2).toUpperCase();
}

const AVATAR_GRADIENTS = [
  "from-violet-600 to-fuchsia-600",
  "from-rose-600 to-red-700",
  "from-indigo-600 to-violet-700",
  "from-fuchsia-600 to-pink-700",
  "from-red-600 to-rose-700",
  "from-purple-600 to-indigo-700",
];

export function avatarGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}
