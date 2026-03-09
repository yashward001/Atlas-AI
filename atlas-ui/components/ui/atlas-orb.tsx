"use client";

import { memo } from "react";
import { motion } from "framer-motion";

export type AtlasState = "dormant" | "listening" | "thinking" | "responding";

interface AtlasOrbProps {
  state: AtlasState;
  amplitude?: number;
  compact?: boolean;
}

export const AtlasOrb = memo(function AtlasOrb({ state, amplitude = 0, compact = false }: AtlasOrbProps) {
  const size = compact ? "h-14 w-14" : "h-[200px] w-[200px]";
  const ringBase = compact ? "h-14 w-14" : "h-[220px] w-[220px]";

  const glow =
    state === "dormant"
      ? "shadow-[0_0_24px_rgba(138,99,255,0.25)]"
      : state === "listening"
        ? "shadow-[0_0_56px_rgba(99,102,241,0.55)]"
        : state === "thinking"
          ? "shadow-[0_0_46px_rgba(138,99,255,0.5)]"
          : "shadow-[0_0_40px_rgba(99,102,241,0.4)]";

  const scaleBoost = state === "listening" ? 1 + Math.min(amplitude * 0.2, 0.2) : 1;

  return (
    <div className={`relative flex items-center justify-center ${ringBase}`}>
      {state === "thinking" ? (
        <>
          <div className="absolute inset-0 rounded-full border border-[var(--orb-ring)]/60 animate-[spin_6s_linear_infinite]" />
          <div className="absolute inset-[10%] rounded-full border border-[var(--orb-ring)]/40 animate-[spin_8s_linear_infinite_reverse]" />
        </>
      ) : null}

      {state === "listening" ? (
        <div className="absolute inset-[-10%] flex items-end justify-center gap-1">
          {Array.from({ length: 18 }).map((_, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full bg-indigo-200/80 animate-wave"
              style={{ animationDelay: `${i * 0.06}s`, height: `${10 + Math.max(8, amplitude * 48)}px` }}
            />
          ))}
        </div>
      ) : null}

      <motion.div
        animate={
          state === "dormant"
            ? { scale: [1, 1.04, 1], opacity: [0.6, 0.78, 0.6] }
            : state === "listening"
              ? { scale: [scaleBoost, scaleBoost + 0.03, scaleBoost], opacity: 1 }
              : state === "thinking"
                ? { scale: [1, 1.06, 1], opacity: 1 }
                : { scale: [1, 1.02, 1], opacity: 1 }
        }
        className={`${size} ${glow} rounded-full border border-[var(--orb-ring)] bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.35),rgba(138,99,255,0.45)_38%,rgba(10,14,26,0.9)_80%)]`}
        transition={{
          duration: state === "thinking" ? 1.2 : 2.2,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
    </div>
  );
});

