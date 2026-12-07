import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "danger" | "ghost" | "dark";
};

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-gradient-to-br from-plum to-plum-deep text-white shadow-[0_8px_24px_-12px_rgba(139,92,246,0.9)] hover:brightness-110 active:scale-[0.98]",
  danger:
    "bg-gradient-to-br from-blood to-blood-deep text-white shadow-[0_8px_24px_-12px_rgba(225,29,72,0.9)] hover:brightness-110 active:scale-[0.98]",
  ghost:
    "border border-edge text-mist hover:text-bone hover:border-plum/60 hover:bg-white/[0.03] active:scale-[0.98]",
  dark: "bg-raised text-bone border border-edge hover:border-plum/50 active:scale-[0.98]",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export function Field({ label, hint, className = "", ...props }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium tracking-wide text-mist uppercase">
        {label}
      </span>
      <input
        className={`h-12 w-full rounded-xl border border-edge bg-abyss/80 px-4 text-bone placeholder:text-mist/50 outline-none transition-colors focus:border-plum/70 focus:ring-2 focus:ring-plum/25 ${className}`}
        {...props}
      />
      {hint ? <span className="mt-1 block text-xs text-mist/70">{hint}</span> : null}
    </label>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "live" | "done" }) {
  const tones = {
    neutral: "border-edge text-mist",
    live: "border-blood/50 text-blood bg-blood/10",
    done: "border-plum/50 text-plum bg-plum/10",
  } as const;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-widest uppercase ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`glass rounded-2xl p-4 sm:p-5 ${className}`}>{children}</section>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mb-3 text-xs font-semibold tracking-[0.18em] text-mist uppercase">
      {children}
    </h2>
  );
}
