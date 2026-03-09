# atlas-ui

UI-only Next.js (App Router + TypeScript) prototype for an Atlas console.

## Run locally

```bash
cd atlas-ui
npm install
npm run dev
```

Open `http://localhost:3000`.

## Wake shortcut

- Use `Ctrl + Space` (Windows/Linux) or `Cmd + Space` (macOS, if available) to trigger wake.
- You can also press the on-screen `Wake` button in `IDLE`.

## Test the UI with simulation controls

1. Wake Atlas (`Ctrl/Cmd + Space` or `Wake`).
2. Press `Start Talking` to enter voice listening.
3. Use `Simulate User Speech` to stream a user transcript line (partial -> final).
4. Use `Simulate Agent Response` to run `THINKING -> SPEAKING`, stream assistant text, then generate mock action cards.
5. Use `Stop Talking`, `Interrupt`, `Mute`, and `Close` to test session controls.
6. Open/close the right-side Trace panel to inspect event timeline.

## Option A behavior (voice primary)

When Atlas is in `VOICE_LISTENING`:

- Typing is treated as **constraints input** (it fills the constraints field).
- Typing does **not** stop or switch away from voice listening.
- Pressing `Enter` commits the current constraint as a chip.
- A trace event is logged as: `Constraint applied: ...`.

## Project structure

```text
atlas-ui/
  app/
    globals.css
    layout.tsx
    page.tsx
  components/
    ActionCards.tsx
    ConstraintsBar.tsx
    Orb.tsx
    TracePanel.tsx
    Transcript.tsx
    WakeHint.tsx
  lib/
    stateMachine.ts
  styles/
    console.css
```
# Atlas-AI
