import { AtlasStage } from "@/lib/atlas-types";

const stageLabels: Record<AtlasStage, string> = {
  idle: "Idle",
  awake: "Awake",
  voice: "Voice Interface",
  text: "Text Interface"
};

interface StatusChipProps {
  stage: AtlasStage;
}

export function StatusChip({ stage }: StatusChipProps) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-atlas-line bg-atlas-panel/70 px-3 py-1 text-xs uppercase tracking-[0.18em] text-atlas-muted">
      <span className="h-2 w-2 rounded-full bg-atlas-accent" />
      {stageLabels[stage]}
    </span>
  );
}
