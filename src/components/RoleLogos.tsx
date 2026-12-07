import type { ReactElement } from "react";
import type { AssignedRole, Team } from "@/lib/types";

const FALLBACK_EMOJI: Record<Team, string> = {
  mafia: "🕶️",
  town: "🛡️",
  neutral: "🎲",
};

const NAMED_EMOJI: Record<string, string> = {
  Sheriff: "⭐",
  Jester: "🃏",
  Vigilante: "🔫",
  Bodyguard: "🛡️",
  Hitman: "🕴️",
};

function SkullLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <radialGradient id="mafia-bg" cx="50%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="55%" stopColor="#9f1239" />
          <stop offset="100%" stopColor="#4c0519" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#mafia-bg)" />
      <path
        d="M32 11c-9.4 0-17 6.9-17 15.4 0 5.2 2.7 9 5.9 11.6v5.9c0 1.6 1.1 2.8 2.7 2.8h16.8c1.6 0 2.7-1.2 2.7-2.8v-5.9c3.2-2.6 5.9-6.4 5.9-11.6C49 17.9 41.4 11 32 11z"
        fill="#f8fafc"
      />
      <ellipse cx="24.5" cy="27.5" rx="5.6" ry="6.2" fill="#4c0519" />
      <ellipse cx="39.5" cy="27.5" rx="5.6" ry="6.2" fill="#4c0519" />
      <circle cx="25.5" cy="28" r="1.8" fill="#ef4444" />
      <circle cx="40.5" cy="28" r="1.8" fill="#ef4444" />
      <path d="M32 33.5l-3 5.5h6z" fill="#4c0519" />
      <path d="M24 44v6M32 44v6M40 44v6" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M22 47.5h20" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function DoctorLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <radialGradient id="doctor-bg" cx="50%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#2dd4bf" />
          <stop offset="55%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#042f2e" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#doctor-bg)" />
      <path
        d="M32 12l16 6v12.5c0 10.4-6.8 17.6-16 21.5-9.2-3.9-16-11.1-16-21.5V18z"
        fill="#f8fafc"
      />
      <path
        d="M32 12l16 6v12.5c0 10.4-6.8 17.6-16 21.5z"
        fill="#e2e8f0"
      />
      <rect x="28.6" y="21" width="6.8" height="22" rx="2" fill="#0f766e" />
      <rect x="21" y="27.6" width="22" height="6.8" rx="2" fill="#0f766e" />
    </svg>
  );
}

function DetectiveLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <radialGradient id="detective-bg" cx="50%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="55%" stopColor="#4338ca" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#detective-bg)" />
      <circle cx="28" cy="27" r="12" fill="none" stroke="#f8fafc" strokeWidth="4.5" />
      <circle cx="28" cy="27" r="7.5" fill="#c7d2fe" opacity="0.35" />
      <path
        d="M36.5 35.5L48 47"
        stroke="#f8fafc"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M23.5 27c1.4-2.6 4.4-3.6 7-2.4M24.5 31c1.6-1.8 4.2-2.2 6.2-1"
        stroke="#4338ca"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

function CivilianLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <radialGradient id="civilian-bg" cx="50%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#c4b5fd" />
          <stop offset="55%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#2e1065" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="url(#civilian-bg)" />
      <circle cx="32" cy="24.5" r="9" fill="#f8fafc" />
      <path
        d="M14 50c1.5-9.5 8.8-15 18-15s16.5 5.5 18 15c-4.5 4-11 6.5-18 6.5S18.5 54 14 50z"
        fill="#f8fafc"
      />
    </svg>
  );
}

const LOGOS: Record<string, (props: { className?: string }) => ReactElement> = {
  Mafia: SkullLogo,
  Doctor: DoctorLogo,
  Detective: DetectiveLogo,
  Civilian: CivilianLogo,
};

type Props = {
  role: Pick<AssignedRole, "name" | "team">;
  className?: string;
};

export default function RoleLogo({ role, className }: Props) {
  const Logo = LOGOS[role.name];
  if (Logo) return <Logo className={className} />;
  const emoji = NAMED_EMOJI[role.name] ?? FALLBACK_EMOJI[role.team];
  return (
    <span className={`flex items-center justify-center ${className ?? ""}`} aria-hidden>
      <span className="text-[0.9em] leading-none">{emoji}</span>
    </span>
  );
}
