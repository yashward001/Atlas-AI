export type AtlasUIState =
  | "IDLE"
  | "AWAKE"
  | "VOICE_LISTENING"
  | "VOICE_THINKING"
  | "VOICE_SPEAKING"
  | "VOICE_ACTING"
  | "VOICE_INTERRUPTED"
  | "TEXT_COMPOSING"
  | "NEEDS_APPROVAL";

export interface AtlasMachineContext {
  textDraft: string;
  constraintDraft: string;
  constraintChips: string[];
  approvalReason: string | null;
  returnStateAfterApproval: AtlasUIState;
}

export interface AtlasMachineState {
  value: AtlasUIState;
  context: AtlasMachineContext;
}

export type AtlasMachineEvent =
  | { type: "WAKE" }
  | { type: "SLEEP" }
  | { type: "START_TYPING" }
  | { type: "START_TALKING" }
  | { type: "STOP_TALKING" }
  | { type: "TYPE_INPUT"; value: string }
  | { type: "PRESS_ENTER_ON_CONSTRAINTS" }
  | { type: "INTERRUPT" }
  | { type: "SIMULATE_AGENT_THINKING" }
  | { type: "SIMULATE_AGENT_SPEAKING" }
  | { type: "SIMULATE_AGENT_ACTING" }
  | { type: "REQUEST_APPROVAL"; reason: string; returnTo?: AtlasUIState }
  | { type: "APPROVAL_GRANTED" }
  | { type: "APPROVAL_DENIED" };

export const initialState: AtlasMachineState = {
  value: "IDLE",
  context: {
    textDraft: "",
    constraintDraft: "",
    constraintChips: [],
    approvalReason: null,
    returnStateAfterApproval: "AWAKE"
  }
};

function withState(state: AtlasMachineState, next: AtlasUIState): AtlasMachineState {
  return { ...state, value: next };
}

export function transition(state: AtlasMachineState, event: AtlasMachineEvent): AtlasMachineState {
  switch (event.type) {
    case "WAKE":
      return state.value === "IDLE" ? withState(state, "AWAKE") : state;

    case "SLEEP":
      return {
        ...withState(state, "IDLE"),
        context: {
          ...state.context,
          textDraft: "",
          constraintDraft: "",
          approvalReason: null
        }
      };

    case "START_TYPING":
      return state.value === "IDLE" ? state : withState(state, "TEXT_COMPOSING");

    case "START_TALKING":
      return state.value === "IDLE" ? state : withState(state, "VOICE_LISTENING");

    case "STOP_TALKING":
      if (
        state.value === "VOICE_LISTENING" ||
        state.value === "VOICE_THINKING" ||
        state.value === "VOICE_SPEAKING" ||
        state.value === "VOICE_ACTING" ||
        state.value === "VOICE_INTERRUPTED"
      ) {
        return withState(state, "AWAKE");
      }
      return state;

    case "TYPE_INPUT":
      if (state.value === "VOICE_LISTENING") {
        // Option A: typing while listening edits constraint draft and does not stop listening.
        return {
          ...state,
          context: {
            ...state.context,
            constraintDraft: event.value
          }
        };
      }
      if (state.value === "TEXT_COMPOSING") {
        return {
          ...state,
          context: {
            ...state.context,
            textDraft: event.value
          }
        };
      }
      return state;

    case "PRESS_ENTER_ON_CONSTRAINTS":
      if (state.value !== "VOICE_LISTENING") return state;
      if (!state.context.constraintDraft.trim()) return state;
      return {
        ...state,
        context: {
          ...state.context,
          constraintChips: [...state.context.constraintChips, state.context.constraintDraft.trim()],
          constraintDraft: ""
        }
      };

    case "INTERRUPT":
      if (
        state.value !== "VOICE_LISTENING" &&
        state.value !== "VOICE_THINKING" &&
        state.value !== "VOICE_SPEAKING" &&
        state.value !== "VOICE_ACTING"
      ) {
        return state;
      }
      // Single action that models "interrupted then listening" by resolving to listening.
      return withState(withState(state, "VOICE_INTERRUPTED"), "VOICE_LISTENING");

    case "SIMULATE_AGENT_THINKING":
      if (state.value !== "VOICE_LISTENING") return state;
      return withState(state, "VOICE_THINKING");

    case "SIMULATE_AGENT_SPEAKING":
      if (state.value !== "VOICE_THINKING" && state.value !== "VOICE_LISTENING") return state;
      return withState(state, "VOICE_SPEAKING");

    case "SIMULATE_AGENT_ACTING":
      if (state.value !== "VOICE_SPEAKING" && state.value !== "VOICE_LISTENING") return state;
      return withState(state, "VOICE_ACTING");

    case "REQUEST_APPROVAL":
      if (state.value === "IDLE") return state;
      return {
        ...withState(state, "NEEDS_APPROVAL"),
        context: {
          ...state.context,
          approvalReason: event.reason,
          returnStateAfterApproval: event.returnTo ?? state.value
        }
      };

    case "APPROVAL_GRANTED":
      if (state.value !== "NEEDS_APPROVAL") return state;
      return {
        ...withState(state, state.context.returnStateAfterApproval),
        context: {
          ...state.context,
          approvalReason: null
        }
      };

    case "APPROVAL_DENIED":
      if (state.value !== "NEEDS_APPROVAL") return state;
      return {
        ...withState(state, "AWAKE"),
        context: {
          ...state.context,
          textDraft: "",
          constraintDraft: "",
          approvalReason: null,
          returnStateAfterApproval: "AWAKE"
        }
      };

    default:
      return state;
  }
}

export const WAKE = (): AtlasMachineEvent => ({ type: "WAKE" });
export const SLEEP = (): AtlasMachineEvent => ({ type: "SLEEP" });
export const START_TYPING = (): AtlasMachineEvent => ({ type: "START_TYPING" });
export const START_TALKING = (): AtlasMachineEvent => ({ type: "START_TALKING" });
export const STOP_TALKING = (): AtlasMachineEvent => ({ type: "STOP_TALKING" });
export const TYPE_INPUT = (value: string): AtlasMachineEvent => ({ type: "TYPE_INPUT", value });
export const PRESS_ENTER_ON_CONSTRAINTS = (): AtlasMachineEvent => ({
  type: "PRESS_ENTER_ON_CONSTRAINTS"
});
export const INTERRUPT = (): AtlasMachineEvent => ({ type: "INTERRUPT" });
export const SIMULATE_AGENT_THINKING = (): AtlasMachineEvent => ({
  type: "SIMULATE_AGENT_THINKING"
});
export const SIMULATE_AGENT_SPEAKING = (): AtlasMachineEvent => ({
  type: "SIMULATE_AGENT_SPEAKING"
});
export const SIMULATE_AGENT_ACTING = (): AtlasMachineEvent => ({
  type: "SIMULATE_AGENT_ACTING"
});
export const REQUEST_APPROVAL = (
  reason: string,
  returnTo?: AtlasUIState
): AtlasMachineEvent => ({
  type: "REQUEST_APPROVAL",
  reason,
  returnTo
});
export const APPROVAL_GRANTED = (): AtlasMachineEvent => ({ type: "APPROVAL_GRANTED" });
export const APPROVAL_DENIED = (): AtlasMachineEvent => ({ type: "APPROVAL_DENIED" });
