interface ConstraintsBarProps {
  value: string;
  chips: string[];
  disabled?: boolean;
  onChange: (next: string) => void;
  onCommit: () => void;
}

export function ConstraintsBar({ value, chips, disabled = false, onChange, onCommit }: ConstraintsBarProps) {
  return (
    <div className="w-full rounded-2xl border border-atlas-line bg-white/80 p-3 shadow-sm">
      <label className="mb-2 block text-xs uppercase tracking-[0.12em] text-atlas-muted">
        Add constraints (optional)...
      </label>
      <input
        className="w-full rounded-xl border border-atlas-line bg-white px-3 py-2 text-sm text-atlas-text outline-none transition focus:border-atlas-accent"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onCommit();
          }
        }}
        placeholder={disabled ? "Start talking to add live constraints" : "Keep it concise, include dates, avoid jargon"}
        value={value}
      />
      <p className="mt-2 text-[11px] text-atlas-muted">Enter to apply</p>
      {chips.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {chips.map((chip, index) => (
            <span
              key={`${chip}-${index}`}
              className="rounded-full border border-atlas-accent/40 bg-atlas-accent/10 px-2.5 py-1 text-xs text-atlas-text"
            >
              {chip}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
