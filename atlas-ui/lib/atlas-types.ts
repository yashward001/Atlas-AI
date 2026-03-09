export type AtlasStage = "idle" | "awake" | "voice" | "text";

export type AtlasEvent =
  | { type: "WAKE" }
  | { type: "SLEEP" }
  | { type: "START_VOICE" }
  | { type: "STOP_VOICE" }
  | { type: "OPEN_TEXT" }
  | { type: "SEND_TEXT"; payload: string };

export interface AtlasState {
  stage: AtlasStage;
  isListening: boolean;
  transcript: string[];
  inputDraft: string;
}
