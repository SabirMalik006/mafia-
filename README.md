# Mafia — Premium Party Game

A lightweight, mobile-first Mafia social deduction game for friends playing in person.

- Host creates a game, configures roles, and shares one link.
- Players open the link, pick a name, and join with a private identity.
- When the host starts the game, roles are assigned randomly on the server.
- Every player taps their own card to privately reveal their role — nobody else can see it.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS v4
- MongoDB Atlas + Mongoose
- Lucide React + Framer Motion
- Deployed on Vercel

## Local Development

```bash
npm install
cp .env.example .env.local   # set MONGODB_URI to your Atlas connection string
npm run dev
```

Open http://localhost:3000

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |

## Deploy to Vercel

1. Push this repository to GitHub.
2. Create a project on [Vercel](https://vercel.com) and import the repo.
3. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
   - Add a database user and allow network access (0.0.0.0/0 for Vercel, or Vercel's IPs).
   - Create a database named `mafia`.
4. In Vercel → Project → Settings → Environment Variables, add:

   | Name | Value |
   | --- | --- |
   | `MONGODB_URI` | your Atlas connection string |

5. Deploy. Vercel picks up `npm run build` automatically.

## How It Works

| Route | Purpose |
| --- | --- |
| `/` | Landing page |
| `/create` | Host creates a game |
| `/join` | Join with a code or link |
| `/game/[gameId]` | Public join link shared with players |
| `/host/[gameId]` | Host control room (player list, roles, start) |
| `/play/[gameId]` | A player's private return link |

## Security Notes

- Host and player access tokens are random 24-byte values; only SHA-256 hashes are stored in MongoDB.
- Role assignments are created exclusively in server-side API routes and are returned only to the player whose token matches that player.
- The players API never returns roles or tokens — only `playerId` and `displayName`.
- Player identity is keyed by `playerId` + `accessTokenHash`, never by display name, so renaming never changes identity.
