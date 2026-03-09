import { AtlasEvent, AtlasState } from "./atlas-types";

export const initialAtlasState: AtlasState = {
  stage: "idle",
  isListening: false,
  transcript: [],
  inputDraft: ""
};

const simulatedVoiceLines = [
  "Atlas online. Awaiting instruction.",
  "Systems stable. Ready for your next command.",
  "Telemetry synced. Listening window active."
];

let voiceLineIndex = 0;

function getNextVoiceLine() {
  const line = simulatedVoiceLines[voiceLineIndex % simulatedVoiceLines.length];
  voiceLineIndex += 1;
  return line;
}

export function atlasReducer(state: AtlasState, event: AtlasEvent): AtlasState {
  switch (event.type) {
    case "WAKE":
      return {
        ...state,
        stage: "awake",
        isListening: false
      };

    case "SLEEP":
      return {
        ...state,
        stage: "idle",
        isListening: false,
        inputDraft: ""
      };

    case "START_VOICE":
      if (state.stage === "idle") return state;
      return {
        ...state,
        stage: "voice",
        isListening: true,
        transcript: [...state.transcript, getNextVoiceLine()]
      };

    case "STOP_VOICE":
      return {
        ...state,
        stage: state.stage === "voice" ? "awake" : state.stage,
        isListening: false
      };

    case "OPEN_TEXT":
      if (state.stage === "idle") return state;
      return {
        ...state,
        stage: "text",
        isListening: false
      };

    case "SEND_TEXT": {
      const value = event.payload.trim();
      if (!value) return state;
      return {
        ...state,
        stage: "text",
        transcript: [...state.transcript, `You: ${value}`],
        inputDraft: ""
      };
    }

    default:
      return state;
  }
}
