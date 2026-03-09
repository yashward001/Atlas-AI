export interface TraceEvent {
  id: string;
  group: "Conversation" | "Planning" | "Execution" | "Verification";
  timestamp: string;
  label: string;
  detail: string;
}

interface TracePanelProps {
  collapsed: boolean;
  events: TraceEvent[];
  onToggle: () => void;
  debugEnabled?: boolean;
  onToggleDebug?: () => void;
}

export function TracePanel({ collapsed, events, onToggle, debugEnabled = false, onToggleDebug }: TracePanelProps) {
  if (collapsed) {
    return (
      <button
        aria-label="Open trace panel"
        className="fixed right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full border border-white/20 bg-slate-950/55 px-2.5 py-1 text-[10px] font-medium tracking-[0.08em] text-white/75 backdrop-blur-md transition hover:bg-slate-900/70 hover:text-white"
        onClick={onToggle}
        type="button"
      >
        Trace ▸
      </button>
    );
  }

  return (
    <aside
      className="fixed right-4 top-4 z-20 h-[calc(100vh-2rem)] w-[19rem] rounded-2xl border border-white/10 bg-slate-950/45 shadow-[0_24px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-all duration-300"
    >
      <button
        aria-label="Close trace panel"
        className="fixed right-3 top-3 z-30 inline-flex items-center gap-1 rounded-full border border-cyan-200/45 bg-cyan-300/25 px-2.5 py-1 text-[10px] font-medium tracking-[0.08em] text-cyan-50 shadow-[0_0_22px_rgba(34,211,238,0.32)] backdrop-blur-md transition hover:bg-cyan-300/35"
        onClick={onToggle}
        type="button"
      >
        Close
      </button>

      <div className="flex items-center justify-between px-3 pb-2 pt-3">
        <p className="text-[10px] uppercase tracking-[0.18em] text-white/50">Developer Trace</p>
        <div className="flex items-center gap-1.5">
          {onToggleDebug ? (
            <button
              aria-label="Toggle debug controls"
              className={`inline-flex h-7 items-center rounded-full border px-2 text-[10px] tracking-[0.12em] transition ${
                debugEnabled
                  ? "border-cyan-300/35 bg-cyan-400/15 text-cyan-100"
                  : "border-white/15 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
              }`}
              onClick={onToggleDebug}
              type="button"
            >
              Debug
            </button>
          ) : null}
        </div>
      </div>

      <div className="h-[calc(100%-2.75rem)] overflow-y-auto px-3 pb-3">
        {(
          [
            { group: "Conversation", events: events.filter((event) => event.group === "Conversation") },
            { group: "Planning", events: events.filter((event) => event.group === "Planning") },
            { group: "Execution", events: events.filter((event) => event.group === "Execution") },
            { group: "Verification", events: events.filter((event) => event.group === "Verification") }
          ] as const
        ).map((section) =>
          section.events.length > 0 ? (
            <section key={section.group} className="mb-4">
              <div className="mb-1.5 flex items-center justify-between px-1">
                <p className="text-[10px] uppercase tracking-[0.14em] text-white/55">{section.group}</p>
                <span className="text-[10px] text-white/35">{section.events[0].timestamp}</span>
              </div>
              <div className="space-y-2">
                {section.events.map((event) => (
                  <div
                    key={event.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2"
                    title={event.timestamp}
                  >
                    <p className="mb-1 text-xs font-medium text-white/72">{event.label}</p>
                    <p className="text-[11px] leading-relaxed text-white/48">{event.detail}</p>
                  </div>
                ))}
              </div>
            </section>
          ) : null
        )}
      </div>
    </aside>
  );
}
