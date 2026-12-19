# Phase 04 — Fields & Crop Lifecycle

## Objective

Register fields and crop seasons; surface lifecycle-based machinery hints.

## Required screens

- Field list/create/edit (`/fields`).
- Crop season list/create (`/crops`).
- Lifecycle timeline / recommendations panel on My Farm tab.

## Functional expectations

- Bigha + acres display (factor from org/ERP settings when available).
- Optional map pin—document if **development build** required for maps.
- Recommendations as read-only cards tied to season stage (mock rules OK initially).

## Navigation

- My Farm tab → fields / crops stacks.

## Data requirements

- Mock fields/seasons; later ERP `fields` + crop entities per schema lead.

## Interaction states

- Empty farm, geolocation permission denied, invalid area input.

## Acceptance criteria

- [x] Fields/seasons CRUD with AsyncStorage (`useFarmStore`); bigha → acres @ 0.625.
- [x] My Farm tab (Stitch #8) with field cards, next-step hints, timeline links.
- [x] Field detail (#9) + crop lifecycle (#10) with recommendation + stage list.
- [x] Maps documented in `mapsNote` (dev build required for pins).