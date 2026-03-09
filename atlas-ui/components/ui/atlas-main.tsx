"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BookOpenText, Github, Info, Moon, PanelRightOpen, Sun, Workflow } from "lucide-react";
import AnoAI from "@/components/ui/animated-shader-background";
import { AtlasOrb, type AtlasState } from "@/components/ui/atlas-orb";
import { BoltStyleChat } from "@/components/ui/bolt-style-chat";
import Plan from "@/components/ui/agent-plan";
import { Component as EtheralShadow } from "@/components/ui/etheral-shadow";

type AtlasViewPhase = "idle" | "chat";
type ThemeMode = "dark" | "light";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: number;
}

interface OutputItem {
  id: string;
  title: string;
  body: string;
}

interface TraceItem {
  id: string;
  label: string;
  detail: string;
}

const STATUS_LABEL: Record<AtlasState, string> = {
  dormant: "Dormant",
  listening: "Listening",
  thinking: "Thinking",
  responding: "Responding"
};

const SUGGESTED_PROMPTS = [
  "Analyze this codebase",
  "Explain this research paper",
  "Debug my algorithm",
  "Design a system architecture"
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function processQuery(input: string): Promise<string> {
  await sleep(1200);
  const value = input.toLowerCase();
  if (value.includes("email")) return "I drafted a concise email with clear action items and owner assignments.";
  if (value.includes("summarize")) return "Summary ready: key insights, risks, and next steps in a short format.";
  if (value.includes("code")) return "I reviewed the codepath and identified likely failure points and cleanup options.";
  if (value.includes("architecture")) return "I can propose a service-oriented architecture with reliability and scaling tradeoffs.";
  return "Understood. I can help you execute that right now.";
}

export function AtlasMain() {
  const shouldReduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<AtlasViewPhase>("idle");
  const [state, setState] = useState<AtlasState>("dormant");
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [traceOpen, setTraceOpen] = useState(false);
  const [outputsOpen, setOutputsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [outputs, setOutputs] = useState<OutputItem[]>([]);
  const [trace, setTrace] = useState<TraceItem[]>([]);
  const [waveAmp, setWaveAmp] = useState(0.08);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const status = useMemo(() => STATUS_LABEL[state], [state]);

  const pushTrace = useCallback((label: string, detail: string) => {
    setTrace((prev) => [{ id: `${Date.now()}-${Math.random()}`, label, detail }, ...prev].slice(0, 20));
  }, []);

  const stopAudio = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => undefined);
    }
    audioContextRef.current = null;
    analyserRef.current = null;
    setWaveAmp(0.08);
  }, []);

  const dismissToIdle = useCallback(() => {
    setPhase("idle");
    setState("dormant");
    setMessage("");
    setMessages([]);
    setTraceOpen(false);
    setOutputsOpen(false);
    setOutputs([]);
    setTrace([]);
    stopAudio();
  }, [stopAudio]);

  const readAmplitude = useCallback(() => {
    if (!analyserRef.current) return;
    const bins = new Uint8Array(analyserRef.current.frequencyBinCount);
    analyserRef.current.getByteFrequencyData(bins);
    let sum = 0;
    for (const value of bins) sum += value;
    const avg = sum / bins.length / 255;
    setWaveAmp(Math.max(0.08, avg));
    rafRef.current = requestAnimationFrame(readAmplitude);
  }, []);

  const startAudio = useCallback(async () => {
    try {
      stopAudio();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const context = new AudioContext();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioContextRef.current = context;
      analyserRef.current = analyser;
      readAmplitude();
    } catch {
      setWaveAmp(0.2);
    }
  }, [readAmplitude, stopAudio]);

  const runRequest = useCallback(
    async (input: string) => {
      if (!input.trim()) return;
      const userMessage: ChatMessage = {
        id: `${Date.now()}-u`,
        role: "user",
        text: input.trim(),
        createdAt: Date.now()
      };
      setMessages((prev) => [...prev, userMessage]);
      setState("thinking");
      stopAudio();
      pushTrace("Thinking", `Processing: ${input.trim()}`);

      const result = await processQuery(input);
      const assistantMessage: ChatMessage = {
        id: `${Date.now()}-a`,
        role: "assistant",
        text: result,
        createdAt: Date.now()
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setOutputs((prev) => [{ id: `${Date.now()}`, title: "Latest Response", body: result }, ...prev].slice(0, 10));
      setState("responding");
      pushTrace("Responding", "Response generated and rendered.");
    },
    [pushTrace, stopAudio]
  );

  const submitText = useCallback(async () => {
    const trimmed = message.trim();
    if (!trimmed) return;
    if (phase === "idle") {
      setPhase("chat");
      pushTrace("Session", "Idle surface transitioned to chat.");
    }
    setMessage("");
    await runRequest(trimmed);
  }, [message, phase, pushTrace, runRequest]);

  const onMicAction = useCallback(async () => {
    if (state === "listening") {
      pushTrace("Voice", "Captured voice prompt and stopped listening.");
      await runRequest("Summarize this page into key bullet points.");
      return;
    }
    if (phase === "idle") setPhase("chat");
    setState("listening");
    pushTrace("Voice", "Listening started.");
  }, [phase, pushTrace, runRequest, state]);

  useEffect(() => {
    if (phase !== "chat" || state !== "listening") {
      stopAudio();
      return;
    }
    startAudio();
    return () => stopAudio();
  }, [phase, startAudio, state, stopAudio]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const wake = (event.metaKey || event.ctrlKey) && event.code === "Space";
      if (wake) {
        event.preventDefault();
        if (phase === "idle") {
          setPhase("chat");
          pushTrace("Session", "Summoned by hotkey.");
        } else {
          setState((prev) => (prev === "listening" ? "thinking" : "listening"));
        }
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        dismissToIdle();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dismissToIdle, phase, pushTrace]);

  useEffect(() => {
    return () => stopAudio();
  }, [stopAudio]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {phase === "idle" ? (
        <div className="pointer-events-none absolute inset-0 opacity-70">
          <EtheralShadow
            animation={{ scale: 92, speed: 88 }}
            className="h-full w-full"
            color="rgba(98, 102, 241, 0.75)"
            noise={{ opacity: 0.6, scale: 1.1 }}
            showTitle={false}
            sizing="fill"
          />
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-0 opacity-60">
          <AnoAI className="h-full w-full" />
        </div>
      )}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(10,14,26,0.05),rgba(10,14,26,0.72)_65%,rgba(10,14,26,0.95)_100%)]" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-32 pt-4 sm:px-6 lg:px-8">
        <header className="sticky top-4 z-20">
          <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--card-bg)] px-4 py-3 backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/10">
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)] shadow-[0_0_14px_var(--orb-glow)]" />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-wide">Atlas</p>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--text-muted)]">{status}</p>
              </div>
            </div>

            <nav className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] sm:gap-2">
              <a
                className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 transition hover:border-[var(--border-subtle)] hover:bg-white/5"
                href="https://docs.example.com"
                rel="noreferrer"
                target="_blank"
              >
                <BookOpenText size={13} />
                <span className="hidden sm:inline">Docs</span>
              </a>
              <a
                className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 transition hover:border-[var(--border-subtle)] hover:bg-white/5"
                href="https://example.com/about"
                rel="noreferrer"
                target="_blank"
              >
                <Info size={13} />
                <span className="hidden sm:inline">About</span>
              </a>
              <a
                className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 transition hover:border-[var(--border-subtle)] hover:bg-white/5"
                href="https://github.com/example/atlas"
                rel="noreferrer"
                target="_blank"
              >
                <Github size={13} />
                <span className="hidden sm:inline">GitHub</span>
              </a>
              <button
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 transition hover:bg-white/10"
                onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
                type="button"
              >
                {theme === "dark" ? <Sun size={13} /> : <Moon size={13} />}
                <span className="hidden sm:inline">{theme === "dark" ? "Light" : "Dark"}</span>
              </button>
            </nav>
          </div>
        </header>

        <main className="relative flex flex-1 items-center justify-center">
          <AnimatePresence mode="wait">
            {phase === "idle" ? (
              <motion.section
                key="hero"
                animate={{ opacity: 1, y: 0 }}
                className="mx-auto w-full max-w-3xl text-center"
                exit={{ opacity: 0, y: -16, filter: "blur(4px)" }}
                initial={{ opacity: 0, y: 20 }}
                transition={{ duration: shouldReduceMotion ? 0.2 : 0.55, ease: "easeOut" }}
              >
                <div className={`mb-6 flex justify-center ${shouldReduceMotion ? "" : "animate-floatSoft"}`}>
                  <AtlasOrb amplitude={waveAmp} state={state} />
                </div>
                <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Atlas</h1>
                <p className="mt-3 text-lg text-[var(--text-secondary)] sm:text-xl">
                  Your AI copilot for engineering, research, and decisions.
                </p>
                <p className="mx-auto mt-2 max-w-xl text-sm text-[var(--text-muted)] sm:text-base">
                  Summon, ask, and execute. Atlas keeps context, reasons through tasks, and gets out of the way.
                </p>

                <div className="mx-auto mt-8 flex max-w-2xl flex-wrap items-center justify-center gap-2.5">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--card-bg)] px-4 py-2 text-xs text-[var(--text-secondary)] backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-[var(--accent-primary)]/70 hover:text-white hover:shadow-[0_10px_24px_rgba(99,102,241,0.2)]"
                      onClick={() => setMessage(prompt)}
                      type="button"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </motion.section>
            ) : (
              <motion.section
                key="chat"
                animate={{ opacity: 1, y: 0 }}
                className="mx-auto mt-6 w-full max-w-3xl"
                exit={{ opacity: 0, y: 14 }}
                initial={{ opacity: 0, y: 20 }}
                transition={{ duration: shouldReduceMotion ? 0.15 : 0.3 }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-muted)]">Conversation</p>
                  <div className="flex items-center gap-2">
                    <button
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white/5 px-3 py-1 text-xs text-[var(--text-secondary)] hover:bg-white/10"
                      onClick={() => setTraceOpen((prev) => !prev)}
                      type="button"
                    >
                      <Workflow size={13} />
                      Trace
                    </button>
                    <button
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white/5 px-3 py-1 text-xs text-[var(--text-secondary)] hover:bg-white/10"
                      onClick={() => setOutputsOpen((prev) => !prev)}
                      type="button"
                    >
                      <PanelRightOpen size={13} />
                      Outputs
                    </button>
                  </div>
                </div>

                <div className="max-h-[52vh] overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--card-bg)] p-4 backdrop-blur-xl">
                  <AnimatePresence initial={false}>
                    {messages.length === 0 ? (
                      <p className="text-sm text-[var(--text-muted)]">Start with a question to begin.</p>
                    ) : (
                      messages.map((item) => (
                        <motion.article
                          key={item.id}
                          animate={{ opacity: 1, y: 0 }}
                          className={`mb-3 rounded-xl border px-3 py-2 text-sm ${
                            item.role === "user"
                              ? "ml-auto max-w-[85%] border-indigo-300/35 bg-indigo-300/15 text-white"
                              : "mr-auto max-w-[90%] border-[var(--border-subtle)] bg-white/5 text-[var(--text-secondary)]"
                          }`}
                          exit={{ opacity: 0, y: -8 }}
                          initial={{ opacity: 0, y: 10 }}
                          transition={{ duration: shouldReduceMotion ? 0.1 : 0.22 }}
                        >
                          {item.text}
                        </motion.article>
                      ))
                    )}
                  </AnimatePresence>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </main>
      </div>

      <div className="fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
        <div className="w-full max-w-3xl">
          <BoltStyleChat
            autoFocus={phase === "chat"}
            onChange={setMessage}
            onMicClick={() => {
              void onMicAction();
            }}
            onSubmit={() => {
              void submitText();
            }}
            placeholder={phase === "idle" ? "Ask anything..." : "Message Atlas..."}
            showMicButton
            submitLabel="Send"
            value={message}
          />
        </div>
      </div>

      <AnimatePresence>
        {traceOpen && phase === "chat" ? (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            className="fixed left-4 top-20 z-40 h-[calc(100vh-8rem)] w-[340px] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white/95"
            exit={{ opacity: 0, x: -16 }}
            initial={{ opacity: 0, x: -16 }}
          >
            <div className="border-b border-slate-200 px-3 py-2 text-xs uppercase tracking-[0.14em] text-slate-500">
              Trace
            </div>
            <div className="h-[45%] overflow-y-auto border-b border-slate-200 p-3">
              {trace.length === 0 ? (
                <p className="text-xs text-slate-500">No trace events yet.</p>
              ) : (
                trace.map((item) => (
                  <article key={item.id} className="mb-2 rounded-lg border border-slate-200 bg-white p-2">
                    <p className="text-xs font-medium text-slate-700">{item.label}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{item.detail}</p>
                  </article>
                ))
              )}
            </div>
            <div className="h-[55%] overflow-y-auto p-2">
              <Plan />
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {outputsOpen && phase === "chat" ? (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            className="fixed right-4 top-20 z-40 h-[calc(100vh-8rem)] w-[320px] overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--card-bg)] p-3 backdrop-blur-xl"
            exit={{ opacity: 0, x: 16 }}
            initial={{ opacity: 0, x: 16 }}
          >
            <div className="mb-2 text-xs uppercase tracking-[0.14em] text-[var(--text-secondary)]">Outputs</div>
            {outputs.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No outputs yet.</p>
            ) : (
              outputs.map((item) => (
                <article key={item.id} className="mb-2 rounded-xl border border-[var(--border-subtle)] bg-white/5 p-2">
                  <p className="text-xs font-medium text-white">{item.title}</p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{item.body}</p>
                </article>
              ))
            )}
          </motion.aside>
        ) : null}
      </AnimatePresence>

    </div>
  );
}
