"use client";

import { useMemo, useReducer, useState } from "react";
import { atlasReducer, initialAtlasState } from "@/lib/atlas-machine";
import { CommandBar } from "./CommandBar";
import { OrbPulse } from "./OrbPulse";
import { StatusChip } from "./StatusChip";
import { TranscriptPanel } from "./TranscriptPanel";

function stageHint(stage: string, listening: boolean) {
  if (stage === "idle") return "Waiting for wake trigger";
  if (stage === "voice" && listening) return "Listening (simulated)";
  if (stage === "text") return "Text terminal active";
  return "Console active";
}

export function AtlasConsole() {
  const [state, dispatch] = useReducer(atlasReducer, initialAtlasState);
  const [draft, setDraft] = useState("");

  const hint = useMemo(() => stageHint(state.stage, state.isListening), [state.stage, state.isListening]);

  return (
    <section className="w-full max-w-4xl rounded-3xl border border-atlas-line bg-atlas-panel/60 p-6 shadow-2xl backdrop-blur">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-atlas-muted">Atlas Console</p>
          <h1 className="text-2xl font-semibold text-atlas-text">Human Interface</h1>
        </div>
        <StatusChip stage={state.stage} />
      </header>

      <div className="grid gap-6 md:grid-cols-[220px_1fr]">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-atlas-line bg-atlas-bg/70 p-4">
          <OrbPulse active={state.stage === "awake" || state.isListening || state.stage === "text"} />
          <p className="mt-2 text-xs uppercase tracking-[0.16em] text-atlas-muted">{hint}</p>
        </div>

        <div className="space-y-4">
          <TranscriptPanel lines={state.transcript} />
          <CommandBar
            disabled={state.stage === "idle"}
            onChange={setDraft}
            onSend={() => {
              dispatch({ type: "SEND_TEXT", payload: draft });
              setDraft("");
            }}
            value={draft}
          />
        </div>
      </div>

      <footer className="mt-6 grid grid-cols-2 gap-2 md:grid-cols-6">
        <button
          className="rounded-lg border border-atlas-line bg-atlas-bg/60 px-3 py-2 text-xs uppercase tracking-[0.12em] text-atlas-text transition hover:border-atlas-accent/70"
          onClick={() => dispatch({ type: "WAKE" })}
          type="button"
        >
          Wake
        </button>
        <button
          className="rounded-lg border border-atlas-line bg-atlas-bg/60 px-3 py-2 text-xs uppercase tracking-[0.12em] text-atlas-text transition hover:border-atlas-accent/70"
          onClick={() => dispatch({ type: "START_VOICE" })}
          type="button"
        >
          Start Voice
        </button>
        <button
          className="rounded-lg border border-atlas-line bg-atlas-bg/60 px-3 py-2 text-xs uppercase tracking-[0.12em] text-atlas-text transition hover:border-atlas-accent/70"
          onClick={() => dispatch({ type: "STOP_VOICE" })}
          type="button"
        >
          Stop Voice
        </button>
        <button
          className="rounded-lg border border-atlas-line bg-atlas-bg/60 px-3 py-2 text-xs uppercase tracking-[0.12em] text-atlas-text transition hover:border-atlas-accent/70"
          onClick={() => dispatch({ type: "OPEN_TEXT" })}
          type="button"
        >
          Open Text
        </button>
        <button
          className="rounded-lg border border-atlas-line bg-atlas-bg/60 px-3 py-2 text-xs uppercase tracking-[0.12em] text-atlas-text transition hover:border-atlas-accent/70"
          onClick={() => {
            dispatch({ type: "SEND_TEXT", payload: "status report" });
          }}
          type="button"
        >
          Simulate Text
        </button>
        <button
          className="rounded-lg border border-atlas-amber/50 bg-atlas-amber/10 px-3 py-2 text-xs uppercase tracking-[0.12em] text-atlas-amber transition hover:bg-atlas-amber/20"
          onClick={() => {
            setDraft("");
            dispatch({ type: "SLEEP" });
          }}
          type="button"
        >
          Sleep
        </button>
      </footer>
    </section>
  );
}
