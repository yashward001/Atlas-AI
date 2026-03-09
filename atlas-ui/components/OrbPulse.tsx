interface OrbPulseProps {
  active: boolean;
}

export function OrbPulse({ active }: OrbPulseProps) {
  return (
    <div className="relative flex h-40 w-40 items-center justify-center">
      <div
        className={`absolute h-36 w-36 rounded-full border ${
          active ? "animate-pulseRing border-atlas-accent/40" : "border-atlas-line"
        }`}
      />
      <div
        className={`h-24 w-24 rounded-full border bg-gradient-to-br from-atlas-accent/25 via-atlas-panel to-atlas-bg shadow-glow ${
          active ? "border-atlas-accent/60" : "border-atlas-line"
        }`}
      />
    </div>
  );
}
