export interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}

interface SpotlightHighlightProps {
  rect: SpotlightRect;
  visible: boolean;
}

export function SpotlightHighlight({ rect, visible }: SpotlightHighlightProps) {
  return (
    <div
      className={`pointer-events-none absolute transition-all duration-500 ease-out ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      style={{
        left: `${rect.x}%`,
        top: `${rect.y}%`,
        width: `${rect.width}%`,
        height: `${rect.height}%`
      }}
    >
      <div className="h-full w-full rounded-lg border-2 border-atlas-accent/90 bg-atlas-accent/10 shadow-[0_0_0_999px_rgba(15,23,42,0.35)]" />
      <span className="absolute -top-7 left-0 rounded-full bg-atlas-accent px-2.5 py-1 text-[11px] font-medium text-white shadow-sm">
        {rect.label}
      </span>
    </div>
  );
}
