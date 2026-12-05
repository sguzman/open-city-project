# C06 — Audio ontology and M01 test scope

Status: baseline sound ontology written; all cue records planned, no audio generated or licensed for distribution. See [catalog](catalog.json) and [provenance policy](../provenance.md).

## Domain model

A sound class describes the cause or environment (wave, wind, bird, step, vehicle). A cue describes playback policy and semantic trigger. A clip is a versioned recording or synthetic output with its own rights record. A variant set binds multiple compatible clips to a cue; an emitter is a world instance referencing a cue, spatial transform or zone, and state. A bus controls mixing, not simulation behavior. Never infer world geometry from a clip name.

| Bus | Typical content | Behavior |
| --- | --- | --- |
| ambience | Waves, wind, distant traffic | Zone blends; listener-relative stereo or appropriate spatial bed |
| environment | Bird calls and local intermittent cues | Point source, bounded scheduling |
| foley | Footsteps, bench contact | Triggered by surface/interaction event; variant selection |
| vehicle | Engine idle | Point loop; later speed/load parameters |
| UI/music/dialogue | Future separate buses | Not part of this M01 production cue scope |

Define listener, distance attenuation, zone blend, occlusion, voice cap, gain, loop seam, cooldown, variant-selection seed and event identity separately. A cue that is muted or skipped must not change gameplay simulation. Browser audio activation may require a user gesture; test explicitly. No implicit autoplay promise.

## Bounded laboratory

The eight catalog entries are candidate sound classes relevant to R01; M01 only needs a small representative soundscape, proposed waves/wind bed plus concrete step and one point cue, not a complete district or all eight clips. Use neutral synthetic sounds; no identifiable voices, copyrighted music, brands or third-party sample libraries without review. Vehicle sounds are non-brand-specific. Audio is not required to prove the existing graphics smoke test.

## Candidate manufacturing workflow

Generate locally with a rights-reviewed ComfyUI audio model only after recording exact model identity, weights license, output terms, workflow graph/version, prompt, negative prompt if used, seed, duration, sample rate, steps and relevant settings. Record generated file SHA-256, source revision, processing chain, clipping/peak and loop measurements, license decision and attribution. Model license and output rights are distinct; do not assume generated output is freely redistributable. If terms remain ambiguous, quarantine clip and use an original deterministic synthetic test tone or noise in isolated feasibility only. No external service or owner-local ComfyUI access assumed.

Use lossless WAV as working master, evaluate compressed runtime alternatives separately. Proposed study master 48 kHz; mono for point sources where appropriate, stereo for ambience; actual supported formats, decode budgets and target performance are unverified. Validate duration, sample rate, channels, finite sample data, clipping, seam discontinuity, file integrity and rights before promotion. Check browser gesture, native/browser decode, mixing, spatial movement, voice cap, repeated trigger behavior and audible QA separately. No production audio until rights and functional checks pass.

## Owner-local manufacturing

[Local ComfyUI handoff](local-comfyui-handoff.md) records the owner-approved division of work, first wind replacement batch, and model review lead. Candidate synthesis and owner feedback are in [coastal ambience review](../../experiments/coastal-ambience/review.md). Earlier no-local-access statement means agents have no direct machine access, not that owner execution is unavailable.
