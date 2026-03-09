import { AtlasUIState } from "@/lib/stateMachine";

interface OrbProps {
  state: AtlasUIState;
  compact?: boolean;
  showLabel?: boolean;
}

const stateLabel: Record<AtlasUIState, string> = {
  IDLE: "Idle",
  AWAKE: "Awake",
  VOICE_LISTENING: "Listening",
  VOICE_THINKING: "Thinking",
  VOICE_SPEAKING: "Speaking",
  VOICE_ACTING: "Acting",
  VOICE_INTERRUPTED: "Interrupted",
  TEXT_COMPOSING: "Composing",
  NEEDS_APPROVAL: "Needs approval"
};

function stateClasses(state: AtlasUIState): string {
  switch (state) {
    case "IDLE":
      return "scale-100 opacity-75";
    case "AWAKE":
      return "scale-[1.03] animate-pulseRing";
    case "VOICE_LISTENING":
      return "scale-105 animate-pulseRing";
    case "VOICE_THINKING":
      return "scale-105 animate-floatSoft";
    case "VOICE_SPEAKING":
      return "scale-[1.08] animate-pulseFast";
    case "VOICE_ACTING":
      return "scale-[1.06] animate-floatSoft";
    case "VOICE_INTERRUPTED":
      return "scale-95 opacity-90";
    case "TEXT_COMPOSING":
      return "scale-100";
    case "NEEDS_APPROVAL":
      return "scale-[1.02] ring-2 ring-atlas-accent/50";
    default:
      return "";
  }
}

export function Orb({ state, compact = false, showLabel = true }: OrbProps) {
  const frameClass = compact ? "h-16 w-16" : "h-32 w-32";
  const ringClass = compact ? "h-12 w-12" : "h-28 w-28";
  const coreClass = compact ? "h-8 w-8" : "h-20 w-20";

  return (
    <div className={`flex flex-col items-center ${showLabel ? "gap-4" : "gap-0"}`}>
      <div className={`relative flex items-center justify-center ${frameClass}`}>
        <div className={`absolute rounded-full border border-atlas-accent/30 ${ringClass}`} />
        <div
          className={`rounded-full border border-atlas-accent/70 bg-gradient-to-br from-atlas-accent/30 via-atlas-accent/10 to-transparent shadow-glow transition-all duration-300 ${coreClass} ${stateClasses(
            state
          )}`}
        />
      </div>
      {showLabel ? (
        <p className="text-xs uppercase tracking-[0.16em] text-atlas-muted">{stateLabel[state]}</p>
      ) : null}
    </div>
  );
}
