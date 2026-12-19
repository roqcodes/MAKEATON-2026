# Phase 02 — Onboarding & Home

## Objective

Replace placeholder onboarding and home with Stitch-aligned welcome, language preference, and actionable home dashboard.

## Required screens

- Onboarding: welcome, language (hi/en), profile basics (name, phone, village).
- Home: greetings, quick actions (book equipment, assistant, my farm), upcoming bookings snippet.

## Functional expectations

- Persist onboarding completion (AsyncStorage or Supabase profile when auth exists).
- Hindi/English copy with Noto Sans; no broken script shaping.
- Home uses mock or Supabase preview data; loading/empty/error states.

## Navigation

- `/(onboarding)/*` → `/(tabs)` after completion.
- Deep links to `/equipment`, `/assistant`, `/profile`.

## Data requirements

- Mock farmer profile until ERP `customers` contract; optional phone OTP later (Phase 08).

## Interaction states

- Skeleton on home load; empty bookings CTA; onboarding validation errors.

## Acceptance criteria

- [x] Welcome + language + profile onboarding; home dashboard (Stitch #1 / #2 — refine after `npm run stitch:pull`).
- [x] Language preference persisted (AsyncStorage) and reflected via `constants/i18n.ts`.
- [x] Home quick actions, season card, upcoming bookings; assistant tab unchanged.