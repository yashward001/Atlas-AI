"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { VoicePoweredOrb } from "@/components/ui/voice-powered-orb";
import { SpotlightHighlight, type SpotlightRect } from "@/components/SpotlightHighlight";
import { TracePanel, type TraceEvent } from "@/components/TracePanel";
import Plan from "@/components/ui/agent-plan";

type DemoMode =
  | "IDLE"
  | "AWAKE"
  | "TEXT_COMPOSING"
  | "VOICE_LISTENING"
  | "VOICE_THINKING"
  | "VOICE_SPEAKING"
  | "VOICE_ACTING";

type ApprovalAction = "send" | "save";
type CaptionRole = "user" | "atlas" | "system";
type CaptionStatus = "partial" | "final";

interface CaptionItem {
  id: string;
  role: CaptionRole;
  text: string;
  status: CaptionStatus;
  createdAt: number;
  exiting?: boolean;
}

type OutputCard =
  | { id: string; kind: "Draft Email"; subject: string; to: string; preview: string }
  | { id: string; kind: "Plan"; steps: string[] }
  | { id: string; kind: "Options"; options: Array<{ label: "A" | "B"; detail: string }> }
  | { id: string; kind: "Checklist"; items: string[] };

const spotlights: SpotlightRect[] = [
  { x: 12, y: 14, width: 24, height: 16, label: "Outlook compose window" },
  { x: 55, y: 32, width: 30, height: 18, label: "Subject field" },
  { x: 34, y: 66, width: 34, height: 20, label: "Draft status" },
];

const MAX_CAPTION_LINES = 6;
const TTL_FINAL_MS = 10000;
const FADE_OUT_MS = 520;
/* Cubic bezier used throughout — smooth, physical, no bounce */
const E = [0.22, 1, 0.36, 1] as const;

function ts() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function buildAgentCards(): OutputCard[] {
  return [
    {
      id: `draft-${Date.now()}`,
      kind: "Draft Email",
      subject: "Launch Readiness Update",
      to: "ops-leads@atlas.ai, product@atlas.ai",
      preview: "Team, here is the rollout status, key risks, and owners for this week's release window.",
    },
    {
      id: `plan-${Date.now() + 1}`,
      kind: "Plan",
      steps: [
        "Finalize dependency checklist",
        "Confirm owner sign-offs",
        "Run preflight validation",
        "Execute staged rollout",
        "Send stakeholder summary",
      ],
    },
    {
      id: `options-${Date.now() + 2}`,
      kind: "Options",
      options: [
        { label: "A", detail: "Ship this week with reduced scope" },
        { label: "B", detail: "Delay 48h to include full QA sweep" },
      ],
    },
    {
      id: `check-${Date.now() + 3}`,
      kind: "Checklist",
      items: ["Risk log updated", "Backout owner assigned", "Comms draft approved", "Metrics dashboard ready"],
    },
  ];
}

export default function DemoPage() {
  /* ── State ── */
  const [mode, setMode] = useState<DemoMode>("IDLE");
  const [textDraft, setTextDraft] = useState("");
  const [constraintDraft, setConstraintDraft] = useState("");
  const [constraintChips, setConstraintChips] = useState<string[]>([]);
  const [captions, setCaptions] = useState<CaptionItem[]>([]);
  const [traceCollapsed, setTraceCollapsed] = useState(true);
  const [traceEvents, setTraceEvents] = useState<TraceEvent[]>([]);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [voiceDetected, setVoiceDetected] = useState(false);
  const [debugVisible, setDebugVisible] = useState(false);
  const [isPushToTalkActive, setIsPushToTalkActive] = useState(false);
  const [interruptFlashVisible, setInterruptFlashVisible] = useState(false);
  const [manualApprovalHold, setManualApprovalHold] = useState(false);
  const [outputCards, setOutputCards] = useState<OutputCard[]>([]);
  const [pendingApproval, setPendingApproval] = useState<{ cardId: string; action: ApprovalAction } | null>(null);
  const [approvedActions, setApprovedActions] = useState<Record<string, ApprovalAction[]>>({});
  const [outputsCollapsed, setOutputsCollapsed] = useState(true);
  const [planOpen, setPlanOpen] = useState(false);
  const [typingPulse, setTypingPulse] = useState(false);
  const [keycapNear, setKeycapNear] = useState(false);

  /* ── Refs ── */
  const speakingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const agentRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const actingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const captionTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const typingPulseRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keycapRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  /* ── Derived ── */
  const isIdle = mode === "IDLE";
  const isActive = !isIdle;
  const voiceEnabled =
    mode === "VOICE_LISTENING" || mode === "VOICE_THINKING" || mode === "VOICE_SPEAKING" || mode === "VOICE_ACTING";
  const isVoiceMode = voiceEnabled;
  const channelLabel = mode === "TEXT_COMPOSING" ? "⌨ Notes" : "🎙 Listening";
  const captionShiftClass = mode === "VOICE_ACTING" ? "-mt-5" : mode === "VOICE_LISTENING" ? "-mt-2" : "mt-1";
  const actingStep = Math.min(spotlightIndex + 1, spotlights.length);
  const actingProgressRatio = actingStep / Math.max(spotlights.length, 1);
  const progressRadius = 125;
  const progressCircumference = 2 * Math.PI * progressRadius;
  const progressDashOffset = progressCircumference * (1 - actingProgressRatio);
  const approvalRequired = manualApprovalHold || pendingApproval !== null;
  const inputBarDisabled = mode === "VOICE_THINKING";
  const canTypeConstraints = mode === "VOICE_LISTENING" || mode === "VOICE_SPEAKING";

  const orbState =
    approvalRequired
      ? "APPROVAL"
      : interruptFlashVisible
        ? "INTERRUPTED"
        : mode === "VOICE_THINKING"
          ? "THINKING"
          : mode === "VOICE_SPEAKING"
            ? "SPEAKING"
            : mode === "VOICE_ACTING"
              ? "ACTING"
              : mode === "VOICE_LISTENING"
                ? "LISTENING"
                : "IDLE";

  const orbActivityLabel =
    orbState === "THINKING"
      ? "Thinking..."
      : orbState === "SPEAKING"
        ? "Speaking..."
        : orbState === "ACTING"
          ? `Acting ${actingStep}/${spotlights.length}`
          : orbState === "INTERRUPTED"
            ? "Interrupted"
            : orbState === "APPROVAL"
              ? "Approval required"
              : null;

  const captionEmptyState =
    mode === "VOICE_LISTENING"
      ? "listening"
      : mode === "VOICE_THINKING" || mode === "VOICE_SPEAKING" || mode === "VOICE_ACTING"
        ? "working"
        : "idle";

  const visualStatus =
    mode === "VOICE_THINKING"
      ? "Thinking"
      : mode === "VOICE_SPEAKING" || mode === "VOICE_ACTING"
        ? "Responding"
        : isActive
          ? "Listening"
          : "Dormant";

  /* ── Caption helpers ── */
  function pushTrace(group: TraceEvent["group"], label: string, detail: string) {
    setTraceEvents((prev) => [{ id: `${label}-${Date.now()}`, group, timestamp: ts(), label, detail }, ...prev]);
  }

  function clearCaptionTimer(id: string) {
    const timer = captionTimersRef.current[id];
    if (!timer) return;
    clearTimeout(timer);
    delete captionTimersRef.current[id];
  }

  function removeCaptionWithFade(id: string, delay = FADE_OUT_MS) {
    setCaptions((prev) => prev.map((line) => (line.id === id ? { ...line, exiting: true } : line)));
    clearCaptionTimer(id);
    captionTimersRef.current[id] = setTimeout(() => {
      setCaptions((prev) => prev.filter((line) => line.id !== id));
      delete captionTimersRef.current[id];
    }, delay);
  }

  function upsertCaptionPartial(id: string, role: CaptionRole, text: string) {
    let oldestToEvict: string | null = null;
    setCaptions((prev) => {
      const idx = prev.findIndex((line) => line.id === id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], role, text, status: "partial", exiting: false };
        return next;
      }
      const active = prev.filter((line) => !line.exiting);
      const next = [...prev];
      if (active.length >= MAX_CAPTION_LINES) {
        oldestToEvict = active[0]?.id ?? null;
      }
      next.push({ id, role, text, status: "partial", createdAt: Date.now() });
      return next;
    });
    if (oldestToEvict) removeCaptionWithFade(oldestToEvict);
  }

  function finalizeCaption(id: string) {
    setCaptions((prev) => prev.map((line) => (line.id === id ? { ...line, status: "final", exiting: false } : line)));
    clearCaptionTimer(id);
    captionTimersRef.current[id] = setTimeout(() => removeCaptionWithFade(id), TTL_FINAL_MS);
  }

  function addFinalCaption(role: CaptionRole, text: string) {
    const id = `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let oldestToEvict: string | null = null;
    setCaptions((prev) => {
      const active = prev.filter((line) => !line.exiting);
      const next = [...prev];
      if (active.length >= MAX_CAPTION_LINES) oldestToEvict = active[0]?.id ?? null;
      next.push({ id, role, text, status: "final", createdAt: Date.now() });
      return next;
    });
    if (oldestToEvict) removeCaptionWithFade(oldestToEvict);
    clearCaptionTimer(id);
    captionTimersRef.current[id] = setTimeout(() => removeCaptionWithFade(id), TTL_FINAL_MS);
  }

  function requestApproval(cardId: string, action: ApprovalAction) {
    setPendingApproval({ cardId, action });
    pushTrace("Verification", "Approval Gate", `Awaiting approval for ${action.toUpperCase()} on ${cardId}`);
  }

  function resolveApproval(approved: boolean) {
    if (!pendingApproval) return;
    if (approved) {
      const { cardId, action } = pendingApproval;
      setApprovedActions((prev) => ({ ...prev, [cardId]: [...(prev[cardId] ?? []), action] }));
      pushTrace("Verification", "Approved", `${action.toUpperCase()} approved for ${cardId}`);
    } else {
      pushTrace("Verification", "Denied", "Approval denied");
    }
    setPendingApproval(null);
  }

  /* ── Typing pulse ── */
  function triggerTypingPulse() {
    setTypingPulse(true);
    if (typingPulseRef.current) clearTimeout(typingPulseRef.current);
    typingPulseRef.current = setTimeout(() => setTypingPulse(false), 220);
  }

  /* ── Session control ── */
  function openAtlas(source: string, nextMode: DemoMode = "AWAKE") {
    if (!isIdle) return;
    setMode(nextMode);
    /* Focus the text input after the transition settles */
    setTimeout(() => inputRef.current?.focus(), 360);
    pushTrace("Conversation", "Session Started", `Atlas opened via ${source}`);
  }

  function closeAtlas(source: string) {
    setMode("IDLE");
    setConstraintDraft("");
    setOutputCards([]);
    setApprovedActions({});
    setCaptions([]);
    Object.keys(captionTimersRef.current).forEach((key) => clearCaptionTimer(key));
    setPendingApproval(null);
    setManualApprovalHold(false);
    setTypingPulse(false);
    if (speakingRef.current) clearInterval(speakingRef.current);
    if (agentRef.current) clearInterval(agentRef.current);
    if (actingRef.current) clearInterval(actingRef.current);
    speakingRef.current = null;
    agentRef.current = null;
    actingRef.current = null;
    pushTrace("Conversation", "Session Closed", `Atlas closed via ${source}`);
  }

  function startTalking() {
    if (isIdle) return;
    setMode("VOICE_LISTENING");
    pushTrace("Conversation", "Listening", "Microphone open and awaiting user intent");
  }

  function startPushToTalk() {
    if (isIdle) return;
    setIsPushToTalkActive(true);
    setMode("VOICE_LISTENING");
    pushTrace("Conversation", "Push-to-Talk", "Mic held down");
  }

  function stopPushToTalk() {
    if (isIdle || !isPushToTalkActive) return;
    setIsPushToTalkActive(false);
    setMode((prev) => (prev === "VOICE_LISTENING" ? "AWAKE" : prev));
    pushTrace("Conversation", "Push-to-Talk", "Mic released");
  }

  function interruptAgent() {
    if (isIdle) return;
    if (speakingRef.current) clearInterval(speakingRef.current);
    if (agentRef.current) clearInterval(agentRef.current);
    if (actingRef.current) clearInterval(actingRef.current);
    speakingRef.current = null;
    agentRef.current = null;
    actingRef.current = null;
    setInterruptFlashVisible(true);
    window.setTimeout(() => setInterruptFlashVisible(false), 420);
    setMode("VOICE_LISTENING");
    pushTrace("Execution", "Interrupted", "Agent stopped and returned to listening");
  }

  function commitConstraint() {
    const trimmed = constraintDraft.trim();
    if (!trimmed) return;
    setConstraintChips((prev) => [...prev, trimmed]);
    setConstraintDraft("");
    addFinalCaption("system", `Constraint applied: ${trimmed}`);
    pushTrace("Planning", "Constraint Added", trimmed);
  }

  function simulateAgentResponse() {
    if (isIdle) return;
    setMode("VOICE_THINKING");
    pushTrace("Planning", "Planning", "Atlas is drafting structured outputs");

    window.setTimeout(() => {
      setMode("VOICE_SPEAKING");
      pushTrace("Conversation", "Speaking", "Atlas started live response");

      const words = "I can do that. Here is a clean summary with owners milestones and risk notes.".split(" ");
      const chunkSize = 12;
      const chunks: string[] = [];
      for (let c = 0; c < words.length; c += chunkSize) {
        chunks.push(words.slice(c, c + chunkSize).join(" "));
      }
      let chunkIndex = 0;
      let wordIndex = 0;
      let activeId = `atlas-live-${Date.now()}`;
      if (agentRef.current) clearInterval(agentRef.current);
      agentRef.current = setInterval(() => {
        const chunkWords = chunks[chunkIndex]?.split(" ") ?? [];
        wordIndex += 1;
        const text = chunkWords.slice(0, wordIndex).join(" ");
        const doneChunk = wordIndex >= chunkWords.length;
        upsertCaptionPartial(activeId, "atlas", text);
        if (!doneChunk) return;
        finalizeCaption(activeId);
        chunkIndex += 1;
        wordIndex = 0;
        activeId = `atlas-live-${Date.now()}-${chunkIndex}`;
        const doneAll = chunkIndex >= chunks.length;
        if (!doneAll) return;
        if (agentRef.current) clearInterval(agentRef.current);
        agentRef.current = null;
        setOutputCards(buildAgentCards());
        setMode("VOICE_ACTING");
        pushTrace("Planning", "Outputs Ready", "Generated Draft Email, Plan, Options, and Checklist");
      }, 150);
    }, 900);
  }

  function simulateUserSpeech() {
    if (mode !== "VOICE_LISTENING") return;
    const words = "Please keep this to three bullet points with due dates".split(" ");
    let i = 0;
    const userLineId = `user-live-${Date.now()}`;
    pushTrace("Conversation", "User Speaking", "Live transcription started");
    if (speakingRef.current) clearInterval(speakingRef.current);
    speakingRef.current = setInterval(() => {
      i += 1;
      const text = words.slice(0, i).join(" ");
      const done = i >= words.length;
      upsertCaptionPartial(userLineId, "user", text);
      if (done) {
        if (speakingRef.current) clearInterval(speakingRef.current);
        speakingRef.current = null;
        finalizeCaption(userLineId);
        pushTrace("Conversation", "User Finalized", "Transcript captured");
      }
    }, 180);
  }

  function submitTextRequest() {
    const value = textDraft.trim();
    if (!value) return;
    addFinalCaption("user", value);
    setTextDraft("");
    pushTrace("Conversation", "User Submitted", "Text request submitted");
    setMode("AWAKE");
  }

  /* ── Keyboard handler ── */
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === "t") {
        event.preventDefault();
        setTraceCollapsed((prev) => !prev);
        return;
      }
      if (event.altKey && event.key.toLowerCase() === "d") {
        event.preventDefault();
        setDebugVisible((prev) => !prev);
        pushTrace("Execution", "Debug Toggle", "Debug harness visibility changed");
        return;
      }
      const wake = (event.metaKey || event.ctrlKey) && event.code === "Space";
      if (wake) {
        event.preventDefault();
        openAtlas("hotkey");
        return;
      }
      if (event.key === "Escape" && !isIdle) {
        event.preventDefault();
        closeAtlas("Esc");
        return;
      }
      if (isIdle) return;
      if (mode === "AWAKE" && event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
        setMode("TEXT_COMPOSING");
        setTextDraft(event.key);
        pushTrace("Conversation", "Text Input", "User switched to text compose");
        return;
      }
      if (mode === "VOICE_LISTENING") {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const target = event.target as HTMLElement | null;
        const inputFocused = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";
        if (inputFocused) return;
        if (event.key === "Enter") { event.preventDefault(); commitConstraint(); return; }
        if (event.key === "Backspace") { event.preventDefault(); setConstraintDraft((prev) => prev.slice(0, -1)); return; }
        if (event.key.length === 1) setConstraintDraft((prev) => `${prev}${event.key}`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isIdle, mode, constraintDraft]);

  /* ── VOICE_ACTING step progression ── */
  useEffect(() => {
    if (mode !== "VOICE_ACTING") return;
    setSpotlightIndex(0);
    pushTrace("Execution", "Detected", spotlights[0].label);
    let step = 0;
    if (actingRef.current) clearInterval(actingRef.current);
    actingRef.current = setInterval(() => {
      step += 1;
      if (step >= spotlights.length) {
        if (actingRef.current) clearInterval(actingRef.current);
        actingRef.current = null;
        setMode("VOICE_LISTENING");
        pushTrace("Verification", "Verified", "Execution completed and listening resumed");
        return;
      }
      setSpotlightIndex(step);
      if (step === 1) pushTrace("Execution", "Filled", spotlights[step].label);
      else if (step === 2) pushTrace("Verification", "Verified", "Draft status confirmed");
      else pushTrace("Execution", "Step", spotlights[step].label);
    }, 1100);
    return () => { if (actingRef.current) clearInterval(actingRef.current); actingRef.current = null; };
  }, [mode]);

  useEffect(() => {
    if (mode !== "VOICE_ACTING") return;
    setOutputsCollapsed(false);
    setTraceCollapsed(false);
  }, [mode]);

  /* ── Keycap proximity glow ── */
  useEffect(() => {
    if (!isIdle) { setKeycapNear(false); return; }
    const onMouseMove = (e: MouseEvent) => {
      if (!keycapRef.current) return;
      const rect = keycapRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      setKeycapNear(Math.hypot(e.clientX - cx, e.clientY - cy) < 130);
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, [isIdle]);

  /* ── Cleanup ── */
  useEffect(() => {
    return () => {
      if (typingPulseRef.current) clearTimeout(typingPulseRef.current);
      Object.values(captionTimersRef.current).forEach((timer) => clearTimeout(timer));
      captionTimersRef.current = {};
    };
  }, []);

  /* ════════════════════════════════════════════════════════
     RENDER — single unified layout, state-driven transitions
     ════════════════════════════════════════════════════════ */
  return (
    <main
      className="relative flex min-h-screen flex-col overflow-hidden"
      style={{ background: "radial-gradient(circle at 50% 42%, #0c1428 0%, #060a14 58%, #000000 100%)" }}
    >

      {/* ── Status badge (always rendered, text animates on change) ── */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center pt-6">
        <div
          className={`inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 backdrop-blur-sm ${isIdle ? "animate-breath-pill" : ""}`}
        >
          {isActive ? (
            <motion.span
              animate={{ scale: [1, 1.4, 1], opacity: [0.9, 0.55, 0.9] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              className="inline-block h-[7px] w-[7px] rounded-full bg-cyan-300/90 shadow-[0_0_8px_rgba(103,232,249,0.75)]"
            />
          ) : (
            <span className="inline-block h-[7px] w-[7px] rounded-full bg-cyan-300/55 shadow-[0_0_6px_rgba(103,232,249,0.4)]" />
          )}
          <motion.span
            key={visualStatus}
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: E }}
            className="text-[11px] font-medium tracking-[0.16em] text-white/60"
          >
            {visualStatus}
          </motion.span>
          {isIdle && <span className="ml-1 text-[10px] text-white/28">Wake word: on</span>}
        </div>
      </div>

      {/* ── Main center column ── */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-28 pt-16">

        {/* Atlas wordmark — dims and shrinks when active */}
        <motion.h1
          animate={{ opacity: isActive ? 0.38 : 0.95, y: isActive ? -10 : 0, scale: isActive ? 0.86 : 1 }}
          transition={{ duration: 0.32, ease: E }}
          className="mb-6 select-none text-[46px] font-[450] text-white sm:text-[56px]"
          style={{ letterSpacing: "-0.025em" }}
        >
          Atlas
        </motion.h1>

        {/* ── Orb — same component, same position, animated properties only ── */}
        <div className="relative">
          {/* Listening halo */}
          {(orbState === "LISTENING" || orbState === "INTERRUPTED") ? (
            <div className="orb-listen-halo pointer-events-none absolute inset-[-8%] rounded-full border border-cyan-200/35 bg-cyan-300/10" />
          ) : null}
          {/* Thinking shimmer */}
          {orbState === "THINKING" ? (
            <div className="orb-think-shimmer pointer-events-none absolute inset-[-10%] rounded-full border border-white/25 [background:conic-gradient(from_0deg,rgba(255,255,255,0.03),rgba(255,255,255,0.35),rgba(255,255,255,0.03))]" />
          ) : null}
          {/* Speaking ripple */}
          {orbState === "SPEAKING" ? (
            <>
              <div className="orb-speak-ripple pointer-events-none absolute inset-[-12%] rounded-full border border-cyan-200/40" />
              <div className="orb-speak-ripple pointer-events-none absolute inset-[-12%] rounded-full border border-cyan-200/30" style={{ animationDelay: "480ms" }} />
            </>
          ) : null}
          {/* Acting progress ring */}
          {orbState === "ACTING" ? (
            <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90">
              <circle cx="50%" cy="50%" fill="none" r={progressRadius} stroke="rgba(255,255,255,0.14)" strokeWidth="4" />
              <circle
                cx="50%" cy="50%" fill="none" r={progressRadius}
                stroke="rgba(103,232,249,0.9)"
                strokeDasharray={progressCircumference}
                strokeDashoffset={progressDashOffset}
                strokeLinecap="round" strokeWidth="4"
              />
            </svg>
          ) : null}
          {/* Approval glow */}
          {orbState === "APPROVAL" ? (
            <div className="pointer-events-none absolute inset-[-10%] rounded-full border border-amber-200/55 bg-amber-200/10 shadow-[0_0_48px_rgba(251,191,36,0.35)]" />
          ) : null}
          {/* Interrupt flash */}
          {interruptFlashVisible ? (
            <div className="orb-interrupt-flash pointer-events-none absolute inset-[-5%] rounded-full bg-white/85 mix-blend-screen" />
          ) : null}

          {/*
            THE ORB — breathing slow in idle (scale 0.84→0.875→0.84, opacity 0.42),
            snaps to full presence when active, briefly pulses on each keystroke.
          */}
          <motion.div
            className={`relative h-72 w-72 ${orbState === "ACTING" ? "orb-tight-pulse" : ""}`}
            animate={
              isIdle
                ? { scale: [0.84, 0.875, 0.84], opacity: 0.42 }
                : { scale: typingPulse ? 1.05 : 1, opacity: 1 }
            }
            transition={
              isIdle
                ? {
                    scale: { duration: 4, repeat: Infinity, ease: "easeInOut" },
                    opacity: { duration: 0.28, ease: E },
                  }
                : {
                    duration: typingPulse ? 0.1 : 0.26,
                    ease: E,
                  }
            }
          >
            <VoicePoweredOrb enableVoiceControl={voiceEnabled} onVoiceDetected={setVoiceDetected} />

            {/* Voice-activity sparkle dots */}
            {voiceDetected && (mode === "VOICE_LISTENING" || mode === "VOICE_SPEAKING") ? (
              <>
                <span className="pointer-events-none absolute left-[12%] top-[44%] h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-100/85" />
                <span className="pointer-events-none absolute right-[14%] top-[40%] h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-100/75" style={{ animationDelay: "120ms" }} />
                <span className="pointer-events-none absolute left-[50%] top-[18%] h-1 w-1 animate-pulse rounded-full bg-cyan-100/70" style={{ animationDelay: "260ms" }} />
              </>
            ) : null}

            {/* Activity label badge */}
            {orbActivityLabel ? (
              <span className="absolute left-1/2 top-[89%] -translate-x-1/2 rounded-full border border-white/20 bg-black/30 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-white/85 backdrop-blur-sm">
                {orbActivityLabel}
              </span>
            ) : null}
          </motion.div>
        </div>

        {/* ────────────────────────────────────────────────────
            CONTENT ZONE — idle and active layers occupy the
            same space; transitions cross-fade between them.
            ──────────────────────────────────────────────────── */}
        <div className="relative mt-5 w-full max-w-[640px]" style={{ minHeight: 260 }}>

          {/* ── IDLE LAYER: hint + keycap + tiles ── */}
          <motion.div
            className="absolute inset-x-0 top-0 flex flex-col items-center text-center"
            animate={{
              opacity: isActive ? 0 : 1,
              y: isActive ? 22 : 0,
              filter: isActive ? "blur(4px)" : "blur(0px)",
            }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            style={{ pointerEvents: isActive ? "none" : "auto" }}
          >
            <p className="text-[13px] tracking-wide text-white/50">Press ⌘ Space</p>

            {/* 3D keyboard keycap */}
            <button
              ref={keycapRef}
              className={[
                "pointer-events-auto mt-4 inline-flex items-center gap-2 rounded-[11px] border border-white/[0.15]",
                "bg-gradient-to-b from-white/[0.09] to-black/[0.38] px-7 py-[11px]",
                "text-[15px] font-medium tracking-[0.04em] text-cyan-50/90",
                "transition-all duration-200 hover:-translate-y-[3px] active:translate-y-0",
                keycapNear
                  ? "keycap-near"
                  : "shadow-[0_8px_28px_rgba(34,211,238,0.14),_0_3px_0_rgba(103,232,249,0.22),_inset_0_1px_0_rgba(255,255,255,0.11),_inset_0_-1px_0_rgba(0,0,0,0.16)]",
                "hover:shadow-[0_16px_44px_rgba(34,211,238,0.30),_0_3px_0_rgba(103,232,249,0.34),_inset_0_1px_0_rgba(255,255,255,0.18),_inset_0_-1px_0_rgba(0,0,0,0.22)]",
              ].join(" ")}
              onClick={() => openAtlas("hotkey chip")}
              type="button"
            >
              <span className="text-[13px] opacity-75">⌘</span>
              <span>Space</span>
            </button>

            <p className="mt-3 text-[11px] tracking-wide text-white/38">or say &ldquo;Atlas&rdquo;</p>

            {/* Preview tiles — staggered on exit */}
            <div className="mt-7 grid grid-cols-1 gap-[18px] sm:grid-cols-2">

              {/* Talk tile */}
              <motion.button
                whileHover={{ scale: 1.03, transition: { duration: 0.15 } }}
                className="group relative h-[100px] w-full min-w-[256px] overflow-hidden rounded-2xl border border-white/[0.12] bg-black/[0.22] px-5 text-left backdrop-blur-md transition-[border-color,box-shadow] duration-200 hover:border-cyan-200/30 hover:shadow-[0_14px_36px_rgba(34,211,238,0.14)]"
                onClick={() => openAtlas("voice tile", "VOICE_LISTENING")}
                type="button"
              >
                <span className="pointer-events-none absolute inset-0 rounded-2xl bg-cyan-400/0 transition-all duration-300 group-hover:bg-cyan-400/[0.025]" />
                <div className="flex h-full flex-col justify-center gap-1.5">
                  <p className="text-[13px] font-medium text-white/85">Talk</p>
                  <p className="text-[11px] text-white/48 transition-colors duration-200 group-hover:text-white/68">Hold to speak</p>
                  {/* Ghost waveform */}
                  <div className="mt-1 flex items-end gap-[2.5px]">
                    <span className="mr-2 text-[11px] text-white/38">🎙</span>
                    {Array.from({ length: 14 }, (_, i) => (
                      <span
                        key={i}
                        className="animate-wave-ghost w-[2px] rounded-full bg-cyan-100/38"
                        style={{ animationDelay: `${i * 0.11}s`, animationDuration: `${1.6 + (i % 5) * 0.18}s` }}
                      />
                    ))}
                    <span
                      className="ml-2 inline-block h-[6px] w-[6px] rounded-full bg-cyan-200/55"
                      style={{ animation: "pulse 3s ease-in-out infinite", animationDelay: "0.8s" }}
                    />
                  </div>
                </div>
              </motion.button>

              {/* Type tile */}
              <motion.button
                whileHover={{ scale: 1.03, transition: { duration: 0.15 } }}
                className="group relative h-[100px] w-full min-w-[256px] overflow-hidden rounded-2xl border border-white/[0.12] bg-black/[0.22] px-5 text-left backdrop-blur-md transition-[border-color,box-shadow] duration-200 hover:border-cyan-200/30 hover:shadow-[0_14px_36px_rgba(34,211,238,0.14)]"
                onClick={() => openAtlas("text tile", "TEXT_COMPOSING")}
                type="button"
              >
                <span className="pointer-events-none absolute inset-0 rounded-2xl bg-cyan-400/0 transition-all duration-300 group-hover:bg-cyan-400/[0.025]" />
                <div className="flex h-full flex-col justify-center gap-1.5">
                  <p className="text-[13px] font-medium text-white/85">Type</p>
                  <p className="text-[11px] text-white/48 transition-colors duration-200 group-hover:text-white/68">Ask anything</p>
                  <div className="mt-1 flex items-center gap-1.5 rounded-md border border-white/[0.09] bg-white/[0.04] px-2.5 py-1.5">
                    <p className="text-[11px] italic text-white/38">Draft an email...</p>
                    <span
                      className="inline-block h-[12px] w-[1.5px] rounded-sm bg-cyan-200/80"
                      style={{ animation: "pulse 1.1s ease-in-out infinite" }}
                    />
                  </div>
                </div>
              </motion.button>

            </div>
          </motion.div>

          {/* ── ACTIVE LAYER: wave + captions + execution surface ── */}
          <motion.div
            className="absolute inset-x-0 top-0"
            animate={{ opacity: isActive ? 1 : 0, y: isActive ? 0 : -12 }}
            transition={{ duration: 0.25, ease: E, delay: isActive ? 0.15 : 0 }}
            style={{ pointerEvents: isActive ? "auto" : "none" }}
          >
            {/* Audio waveform bar */}
            {(mode === "VOICE_LISTENING" || mode === "VOICE_THINKING" || mode === "VOICE_SPEAKING" || mode === "VOICE_ACTING") && (
              <div className="mb-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-4">
                {Array.from({ length: 20 }).map((_, i) => (
                  <span
                    key={`wave-${i}`}
                    className={`w-1 rounded-full bg-white/75 ${mode === "VOICE_LISTENING" || mode === "VOICE_SPEAKING" ? "h-5 animate-wave" : "h-2"}`}
                    style={{ animationDelay: `${i * 0.04}s` }}
                  />
                ))}
              </div>
            )}

            {/* Channel label */}
            <div className="mb-2 inline-flex items-center rounded-full border border-white/20 bg-black/20 px-2.5 py-1 text-[10px] uppercase tracking-[0.12em] text-white/70">
              {channelLabel}
            </div>

            {/* Captions */}
            <div className={`w-full space-y-1.5 ${captionShiftClass}`}>
              {captions.length === 0 ? (
                <div className="px-1 py-2 text-sm">
                  {captionEmptyState === "listening" ? (
                    <div className="inline-flex items-center gap-2 text-white/72">
                      <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-cyan-200/85" />
                      Listening...
                    </div>
                  ) : captionEmptyState === "working" ? (
                    <div className="inline-flex items-center gap-2 text-white/68">
                      <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-white/65" />
                      Working...
                    </div>
                  ) : (
                    <span className="text-white/58">Say &quot;Atlas&quot; or start typing.</span>
                  )}
                </div>
              ) : (
                captions.map((line) => (
                  <div
                    key={line.id}
                    className={`animate-fadeSlide flex items-start gap-2 rounded-lg border border-white/8 bg-white/[0.04] px-2.5 py-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.18)] backdrop-blur-lg transition-all duration-500 ${
                      line.exiting ? "translate-y-3 opacity-0" : "translate-y-0 opacity-100"
                    }`}
                  >
                    <span
                      className={`mt-[2px] text-[10px] tracking-[0.08em] ${
                        line.role === "atlas" ? "text-cyan-100/75" : line.role === "system" ? "italic text-white/45" : "text-white/55"
                      }`}
                    >
                      {line.role === "atlas" ? "Atlas" : line.role === "system" ? "System" : "You"}
                    </span>
                    <p
                      className={`text-left text-sm leading-snug ${
                        line.role === "atlas"
                          ? line.status === "partial" ? "text-white/75" : "text-white/93"
                          : line.role === "system"
                            ? "text-white/55 italic"
                            : line.status === "partial" ? "text-white/62" : "text-white/74"
                      }`}
                      style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
                    >
                      {line.text}
                      {line.status === "partial" ? (
                        <span className="ml-1 inline-block h-3 w-[1.5px] animate-pulse rounded-sm bg-cyan-200/90 align-[-1px]" />
                      ) : null}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Execution surface (VOICE_ACTING) */}
            {mode === "VOICE_ACTING" ? (
              <div className="mt-4 overflow-hidden rounded-2xl border border-white/20 bg-slate-200 p-3">
                <p className="mb-2 text-xs uppercase tracking-[0.14em] text-slate-700">Execution Surface</p>
                <div className="relative h-48 rounded-xl border border-slate-300 bg-gradient-to-b from-white to-slate-100">
                  <div className="absolute left-4 top-4 h-8 w-36 rounded-md bg-slate-200" />
                  <div className="absolute right-4 top-4 h-8 w-20 rounded-md bg-slate-200" />
                  <div className="absolute left-4 top-16 h-28 w-40 rounded-lg bg-slate-200/80" />
                  <div className="absolute left-48 top-16 h-14 w-52 rounded-lg bg-slate-200/80" />
                  <div className="absolute left-48 top-32 h-14 w-52 rounded-lg bg-slate-200/80" />
                  <SpotlightHighlight rect={spotlights[spotlightIndex]} visible />
                </div>
              </div>
            ) : null}

            {/* Debug harness */}
            {debugVisible ? (
              <div className="mt-4 rounded-xl border border-white/15 bg-black/20 p-3">
                <p className="mb-2 text-[10px] uppercase tracking-[0.14em] text-white/60">Debug Harness</p>
                <div className="flex flex-wrap gap-2">
                  <button className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] text-white" onClick={startTalking} type="button">Start Talking</button>
                  <button className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] text-white" onClick={simulateUserSpeech} type="button">Sim User</button>
                  <button className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] text-white" onClick={simulateAgentResponse} type="button">Sim Agent</button>
                  <button
                    className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] text-white"
                    onClick={() => { setMode("TEXT_COMPOSING"); pushTrace("Conversation", "Text Input", "Switched to text compose from debug control"); }}
                    type="button"
                  >Start Typing</button>
                  <button
                    className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-[11px] text-white"
                    onClick={() => { setManualApprovalHold((prev) => !prev); pushTrace("Verification", "Approval Hold", manualApprovalHold ? "Manual approval hold dismissed" : "Manual approval hold enabled"); }}
                    type="button"
                  >Toggle Approval</button>
                </div>
              </div>
            ) : null}
          </motion.div>

        </div>
      </div>

      {/* ════════════════════════════════════════════════
          INPUT BAR — always in DOM, opacity fades with mode
          ════════════════════════════════════════════════ */}
      <motion.div
        className="fixed inset-x-0 bottom-6 z-40 flex justify-center px-4"
        animate={{ opacity: isActive ? 1 : 0.28, y: isActive ? 0 : 8 }}
        transition={{ duration: 0.22, ease: E, delay: isActive ? 0.35 : 0 }}
      >
        <div className="w-full max-w-3xl">
          <div className={`rounded-2xl border border-white/20 bg-black/30 p-2 backdrop-blur-md transition-[border-color] duration-200 ${isActive ? "hover:border-white/28" : "pointer-events-none"}`}>
            <div className={`flex items-center gap-2 ${inputBarDisabled ? "opacity-55" : "opacity-100"}`}>
              <div className="flex items-center gap-1 pl-1">
                <button
                  aria-label="Mic"
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full border text-sm transition ${
                    isPushToTalkActive || isVoiceMode
                      ? "border-cyan-300/45 bg-cyan-300/20 text-white"
                      : "border-white/25 bg-white/10 text-white/90 hover:bg-white/15"
                  }`}
                  onPointerCancel={stopPushToTalk}
                  onPointerDown={startPushToTalk}
                  onPointerLeave={stopPushToTalk}
                  onPointerUp={stopPushToTalk}
                  onClick={startTalking}
                  disabled={inputBarDisabled}
                  type="button"
                  title="Mic / Push-to-talk"
                >
                  🎙
                </button>
                <button
                  aria-label="Switch mode"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-sm text-white/90 transition hover:bg-white/15"
                  onClick={() => {
                    if (inputBarDisabled) return;
                    if (isVoiceMode) { setMode("TEXT_COMPOSING"); pushTrace("Conversation", "Text Input", "Switched to text compose"); }
                    else startTalking();
                  }}
                  disabled={inputBarDisabled}
                  type="button"
                  title={isVoiceMode ? "Open text mode" : "Open voice mode"}
                >
                  ＋
                </button>
              </div>

              <div className="min-w-0 flex-1">
                {isVoiceMode ? (
                  <input
                    className="w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-white/45 focus:border-cyan-300/45"
                    disabled={!canTypeConstraints || inputBarDisabled}
                    onChange={(e) => setConstraintDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitConstraint(); } }}
                    placeholder={canTypeConstraints ? "Add constraints... (optional)" : "Constraints available when listening"}
                    value={constraintDraft}
                  />
                ) : (
                  <input
                    ref={inputRef}
                    className="w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-white/45 focus:border-cyan-300/45 focus:shadow-[0_0_0_1px_rgba(103,232,249,0.2)]"
                    disabled={inputBarDisabled || isIdle}
                    onChange={(e) => {
                      if (mode !== "TEXT_COMPOSING") setMode("TEXT_COMPOSING");
                      setTextDraft(e.target.value);
                      triggerTypingPulse();
                    }}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submitTextRequest(); } }}
                    placeholder="Ask Atlas…"
                    value={textDraft}
                  />
                )}
              </div>

              <div className="flex items-center gap-1 pr-1">
                {isVoiceMode ? (
                  <button
                    aria-label="Interrupt"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-sm text-white/90 transition hover:bg-white/15"
                    onClick={interruptAgent}
                    disabled={inputBarDisabled}
                    type="button"
                    title="Interrupt"
                  >⏹</button>
                ) : (
                  <button
                    aria-label="Send"
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-full border text-sm transition ${
                      textDraft.trim() ? "border-cyan-300/45 bg-cyan-300/20 text-white hover:bg-cyan-300/30" : "border-white/15 bg-white/5 text-white/45"
                    }`}
                    disabled={!textDraft.trim()}
                    onClick={submitTextRequest}
                    type="button"
                    title="Send"
                  >↗</button>
                )}
                {isActive && (
                  <button
                    aria-label="Close"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 text-sm text-white/90 transition hover:bg-white/15"
                    onClick={() => closeAtlas("command bar")}
                    disabled={inputBarDisabled}
                    type="button"
                    title="Close"
                  >✕</button>
                )}
              </div>
            </div>

            {isVoiceMode && constraintChips.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2 pl-[84px]">
                {constraintChips.map((chip, i) => (
                  <span key={`${chip}-${i}`} className="rounded-full border border-white/20 bg-white/10 px-2 py-1 text-[11px] text-white/90">
                    {chip}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </motion.div>

      {/* ── Plan panel (always in DOM, dims when idle) ── */}
      <motion.div
        animate={{ opacity: isActive ? 1 : 0.22 }}
        transition={{ duration: 0.3 }}
        style={{ pointerEvents: isActive ? "auto" : "none" }}
      >
        {!planOpen ? (
          <button
            aria-label="Open plan panel"
            className="fixed left-3 top-14 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/55 px-3 py-1.5 text-[11px] font-medium tracking-[0.08em] text-white/75 backdrop-blur-md transition hover:bg-slate-900/70 hover:text-white"
            onClick={() => setPlanOpen(true)}
            type="button"
          >
            Plan ▸
          </button>
        ) : (
          <aside className="fixed left-4 top-14 z-20 h-[calc(100vh-8.5rem)] w-[22rem] overflow-hidden rounded-2xl border border-white/10 bg-white shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
            <div className="flex items-center justify-between px-3 pb-2 pt-3">
              <p className="text-[10px] uppercase tracking-[0.18em] text-slate-500">Agent Plan</p>
              <button
                aria-label="Close plan panel"
                className="inline-flex h-7 items-center rounded-full border border-slate-200 bg-slate-50 px-2 text-[10px] tracking-[0.12em] text-slate-500 transition hover:bg-slate-100"
                onClick={() => setPlanOpen(false)}
                type="button"
              >▾</button>
            </div>
            <div className="h-[calc(100%-2.75rem)] overflow-y-auto">
              <Plan />
            </div>
          </aside>
        )}
      </motion.div>

      {/* ── Outputs panel (always in DOM, dims when idle) ── */}
      <motion.div
        animate={{ opacity: isActive ? 1 : 0.22 }}
        transition={{ duration: 0.3 }}
        style={{ pointerEvents: isActive ? "auto" : "none" }}
      >
        {outputsCollapsed ? (
          <button
            aria-label="Open outputs panel"
            className="fixed right-3 top-14 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/55 px-3 py-1.5 text-[11px] font-medium tracking-[0.08em] text-white/75 backdrop-blur-md transition hover:bg-slate-900/70 hover:text-white"
            onClick={() => setOutputsCollapsed(false)}
            type="button"
          >
            Outputs ▸
          </button>
        ) : (
          <aside className="fixed right-4 top-14 z-20 h-[calc(100vh-8.5rem)] w-[22rem] rounded-2xl border border-white/10 bg-slate-950/45 shadow-[0_24px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl">
            <div className="flex items-center justify-between px-3 pb-2 pt-3">
              <p className="text-[10px] uppercase tracking-[0.18em] text-white/50">Outputs</p>
              <button
                aria-label="Close outputs panel"
                className="inline-flex h-7 items-center rounded-full border border-white/15 bg-white/5 px-2 text-[10px] tracking-[0.12em] text-white/70 transition hover:bg-white/10 hover:text-white"
                onClick={() => setOutputsCollapsed(true)}
                type="button"
              >▾</button>
            </div>
            <div className="h-[calc(100%-2.75rem)] overflow-y-auto px-3 pb-3">
              {outputCards.length === 0 ? (
                <p className="px-1 text-[11px] text-white/35">No outputs yet</p>
              ) : (
                <div className="space-y-3">
                  {outputCards.map((card) => {
                    const pendingForCard = pendingApproval?.cardId === card.id;
                    const approved = approvedActions[card.id] ?? [];
                    return (
                      <article key={card.id} className="rounded-xl border border-white/12 bg-white/[0.03] p-3">
                        <p className="mb-2 text-[10px] uppercase tracking-[0.14em] text-cyan-200/80">{card.kind}</p>

                        {card.kind === "Draft Email" ? (
                          <div className="space-y-1.5 text-xs text-white/80">
                            <p><span className="text-white/50">Subject:</span> {card.subject}</p>
                            <p><span className="text-white/50">To:</span> {card.to}</p>
                            <p className="text-white/70">{card.preview}</p>
                            <div className="mt-2 flex gap-2">
                              <button className="rounded-md border border-white/20 bg-white/10 px-2 py-1 text-[11px] text-white hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50" disabled={approved.includes("save")} onClick={() => requestApproval(card.id, "save")} type="button">
                                {approved.includes("save") ? "Saved" : "Save Draft"}
                              </button>
                              <button className="rounded-md border border-cyan-300/30 bg-cyan-300/15 px-2 py-1 text-[11px] text-cyan-100 hover:bg-cyan-300/25 disabled:cursor-not-allowed disabled:opacity-50" disabled={approved.includes("send")} onClick={() => requestApproval(card.id, "send")} type="button">
                                {approved.includes("send") ? "Sent" : "Send"}
                              </button>
                            </div>
                          </div>
                        ) : null}

                        {card.kind === "Plan" ? (
                          <ol className="list-decimal space-y-1 pl-4 text-xs text-white/80">
                            {card.steps.map((step) => <li key={step}>{step}</li>)}
                          </ol>
                        ) : null}

                        {card.kind === "Options" ? (
                          <div className="space-y-2">
                            {card.options.map((opt) => (
                              <div key={opt.label} className="rounded-lg border border-white/15 bg-white/[0.03] px-2 py-1.5">
                                <p className="text-xs text-white/90">Option {opt.label}</p>
                                <p className="text-[11px] text-white/65">{opt.detail}</p>
                              </div>
                            ))}
                          </div>
                        ) : null}

                        {card.kind === "Checklist" ? (
                          <ul className="space-y-1.5 text-xs text-white/78">
                            {card.items.map((item) => (
                              <li key={item} className="flex items-center gap-2">
                                <span className="inline-block h-1.5 w-1.5 rounded-full bg-cyan-200/80" />
                                {item}
                              </li>
                            ))}
                          </ul>
                        ) : null}

                        {pendingForCard ? (
                          <div className="mt-3 rounded-lg border border-amber-300/25 bg-amber-300/10 p-2">
                            <p className="text-[11px] text-amber-100">
                              Approval required: {pendingApproval?.action === "send" ? "Send message" : "Save draft"}
                            </p>
                            <div className="mt-2 flex gap-2">
                              <button className="rounded-md border border-emerald-300/30 bg-emerald-300/20 px-2 py-1 text-[11px] text-emerald-50" onClick={() => resolveApproval(true)} type="button">Approve</button>
                              <button className="rounded-md border border-white/20 bg-white/10 px-2 py-1 text-[11px] text-white" onClick={() => resolveApproval(false)} type="button">Deny</button>
                            </div>
                          </div>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        )}
      </motion.div>

      {/* ── Trace panel (always in DOM) ── */}
      <TracePanel
        collapsed={traceCollapsed}
        debugEnabled={debugVisible}
        events={traceEvents}
        onToggle={() => setTraceCollapsed((prev) => !prev)}
        onToggleDebug={() => setDebugVisible((prev) => !prev)}
      />

      {/* ── Ready indicator ── */}
      <div className="pointer-events-none absolute bottom-5 left-5 inline-flex items-center gap-1.5 text-[10px] text-white/32">
        <span className="h-[6px] w-[6px] rounded-full bg-emerald-400/65 shadow-[0_0_6px_rgba(52,211,153,0.55)]" />
        Ready
      </div>

    </main>
  );
}
