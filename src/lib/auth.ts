import { createHash, randomBytes } from "crypto";

export function generateToken(): string {
  return randomBytes(24).toString("base64url");
}

export function generateGameId(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let id = "";
  const bytes = randomBytes(8);
  for (let i = 0; i < 8; i++) {
    id += alphabet[bytes[i] % alphabet.length];
  }
  return id;
}

export function generatePlayerId(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let id = "";
  const bytes = randomBytes(6);
  for (let i = 0; i < 6; i++) {
    id += alphabet[bytes[i] % alphabet.length];
  }
  return `P-${id}`;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function bearerToken(request: Request): string | null {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const [scheme, value] = header.split(" ");
  if (scheme !== "Bearer" || !value) return null;
  return value;
}
