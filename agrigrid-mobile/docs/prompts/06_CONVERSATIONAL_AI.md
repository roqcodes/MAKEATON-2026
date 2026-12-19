# Phase 06 — Conversational AI

## Objective

Multilingual voice/text assistant for equipment questions, booking help, and farm context.

## Required screens

- `/assistant` full-screen: transcript, mic control, optional text input.
- Later: Skia orb visual (dev build if needed for heavy graphics).

## Functional expectations

- Push-to-talk or tap-to-talk using **Expo Audio** when added.
- Hindi + English responses; context from profile, bookings, seasons (mock/API).
- Haptics on key events; respect reduced motion.

## Navigation

- Center mic tab bar action only (not a permanent tab route).

## Data requirements

- LLM/agent endpoint TBD; stub with scripted replies in hackathon if needed.

## Interaction states

- Listening, processing, error, offline.

## Acceptance criteria

- [x] `/assistant` dark voice UI (Stitch #6) + `/assistant/summary` (#7).
- [x] Tap mic demo flow (hi/en); text fallback; Reanimated orb + reduced motion.
- [x] Closes with `router.back()`; confirm adds booking. **Expo Audio** deferred.