# R01 — Coastal district

**Status:** bounded district footprint and program approved; implementation underway. Original fictional environment inspired by Venice, Los Angeles. First shared integration region; no other district required.

![Region planning schematic](schematics/plan.svg)

[Machine-readable planning draft](region.json) · [Mobility and expansion](schematics/mobility.md) · [Place and asset requirements](places.md)

## Intent

A pedestrian-friendly beach and promenade beside an active commercial strip and quieter residential blocks. The district should support visual, audio, weather, walking, vehicle and NPC experiments without story dependencies. No real addresses or real businesses. Draft extent 300 × 340 m (excluding visual ocean horizon), six conceptual parcels, twelve road nodes and three reserved expansion connections. These are approved initial test dimensions, not final city-wide scale. Canal inclusion, exact street profiles, production palette and interior accessibility remain open; the alternate 2026 era is approved; final rendering fidelity remains undecided.

## Acceptance gates

M01: representative assets and placeholder humans can be inspected independently. M02: approve layout and scale; validate spatial and graph references, mobility and placement constraints; integrate visually coherent region, weather and sound in native and browser profiles; batch owner review. M03: traffic, pedestrians and interaction scenarios. No production map generation before the layout gate. No requirement to complete all future city extensions.

## Evidence

The draft JSON and SVG are authored together from the same node/parcel table; a one-off structural check verified uniqueness, road endpoints, place containers, port nodes and connectedness. A repeatable generator, formal schema, polygon/clearance checks, navigation and runtime validation remain pending. Diagram shows conceptual parcels and roads, not building footprints or actual lane widths.

## First bounded assembly proposal

[Street-block V0](street-block-v0.md) proposes a 34 × 48 m slice of RD01/P01 using 30 instances of the five existing laboratory assets. Owner approved V0 and liked its rendered captures. Native/browser assembly passed in PR #26; see the executed evidence. The executed block is preserved; wider district layout is approved in the review below.

[District footprint review V1](layout-review-v1.md) recommends retaining the original 300 × 340 m layout and specifies provisional corridor reservations, expansion connections and a staged integration sequence. Owner approved the proposed footprint and delegated reversible layout choices; analytical checks passed in the agent JS environment, standalone analytical CI subsequently passed; production geometry remains unverified.

[Coastal frontage increment A](coastal-frontage-a.md) is the first approved-scope extension: preserve V0 and assemble the three western commercial segments, beach, promenade and visual-only sea plane. Native and browser assembly passed in PR #28; executed evidence recorded. Next increment B connects the inland street grid, parcel envelopes and expansion ports.

[District increment B massing study](district-b-massing.md) defines reversible placeholder envelopes; full district static ground and runtime assembly passed native/browser CI in PR #29.

[Weather state contract V0](weather-study-v0.md) defines the next reversible C07 diagnostic with standalone Nix validation passed in PR #30. The first lighting/fog renderer passed native/browser CI in PR #31; layered cloud comparison and actual elapsed-time transitions passed functional CI in PR #33. Native visual cloud parity, improved cloud silhouettes, precipitation and integrated soundscape remain pending.

[Diagnostic zone audio policy](audio-zone-study-v0.md) passed standalone Nix validation in PR #32; physical audio and integrated playback are not verified.


## Increment C

[Active M02 charter](../../../../milestones/M02-coastal-district/README.md). A/B and V2 diagnostic retained; owner accepted interactive browser and layout, physical audible output confirmed but sound aesthetic poor. Native combined owner QA, D13 and final style remain open. C1 regional profile and source audit precede production family selection. No layout expansion.
