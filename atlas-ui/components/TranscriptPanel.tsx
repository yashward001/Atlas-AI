interface TranscriptPanelProps {
  lines: string[];
}

export function TranscriptPanel({ lines }: TranscriptPanelProps) {
  return (
    <div className="h-48 overflow-y-auto rounded-xl border border-atlas-line bg-atlas-panel/80 p-4">
      <p className="mb-3 text-xs uppercase tracking-[0.16em] text-atlas-muted">Session Log</p>
      <div className="space-y-2">
        {lines.length === 0 ? (
          <p className="text-sm text-atlas-muted">No messages yet. Trigger a simulated event to begin.</p>
        ) : (
          lines.map((line, index) => (
            <p key={`${line}-${index}`} className="animate-fadeSlide text-sm text-atlas-text">
              {line}
            </p>
          ))
        )}
      </div>
    </div>
  );
}
