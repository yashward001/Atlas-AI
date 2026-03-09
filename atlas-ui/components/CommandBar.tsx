interface CommandBarProps {
  disabled: boolean;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
}

export function CommandBar({ disabled, value, onChange, onSend }: CommandBarProps) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-atlas-line bg-atlas-panel/70 p-2">
      <input
        aria-label="Atlas command input"
        className="w-full rounded-lg border border-transparent bg-transparent px-3 py-2 text-sm text-atlas-text outline-none placeholder:text-atlas-muted focus:border-atlas-accent/50"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") onSend();
        }}
        placeholder={disabled ? "Wake Atlas to open text input" : "Type a command..."}
        value={value}
      />
      <button
        className="rounded-lg bg-atlas-accent px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-atlas-bg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled || !value.trim()}
        onClick={onSend}
        type="button"
      >
        Send
      </button>
    </div>
  );
}
