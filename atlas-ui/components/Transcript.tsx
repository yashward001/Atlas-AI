export interface TranscriptLine {
  id: string;
  role: "user" | "agent";
  text: string;
  status: "partial" | "final";
}

interface TranscriptProps {
  lines: TranscriptLine[];
  channelLabel?: string;
}

export function Transcript({ lines, channelLabel }: TranscriptProps) {
  return (
    <div className="w-full rounded-2xl border border-white/20 bg-white/10 p-4 shadow-sm backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-white/80">
          {channelLabel ?? "🎙 Listening"}
        </span>
        <p className="text-[10px] uppercase tracking-[0.16em] text-white/55">Transcript</p>
      </div>
      <div aria-live="polite" className="space-y-2">
        {lines.length === 0 ? (
          <p className="text-sm text-white/60">No transcript yet.</p>
        ) : (
          lines.map((line) => (
            <div key={line.id} className={`flex ${line.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[88%] rounded-2xl border px-3 py-2 ${
                  line.role === "user"
                    ? "border-cyan-200/35 bg-cyan-300/20"
                    : "border-white/15 bg-black/25"
                }`}
              >
                <p className="mb-1 text-[10px] uppercase tracking-[0.12em] text-white/65">
                  {line.role === "user" ? "User" : "Atlas"}
                </p>
                <p className={`text-sm leading-relaxed ${line.status === "partial" ? "text-white/78" : "text-white"}`}>
                  {line.text}
                  {line.status === "partial" ? (
                    <span className="ml-1 inline-block h-3.5 w-1 rounded-sm bg-cyan-300/90 align-[-2px] animate-pulse" />
                  ) : null}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
