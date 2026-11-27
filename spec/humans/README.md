# Humans — modular architecture and M01 placeholder

Status: preliminary human architecture; placeholder specification defined, integration pending. C05 production humans remain separate from the M01 scale fixture. No human asset family is promoted.

## M01 fixture P-HUMAN-01

[Machine-readable contract](placeholder.json) · [Schematic](placeholder.svg). Synthetic upright capsule, total height 1.75 m, radius 0.25 m, cylindrical portion 1.25 m, ground-centered pivot. Visual center 0.875 m; eye reference at 1.62 m; +Z facing marker. These are convenient engineering dimensions, not measured human averages. The capsule is a labeled inspection object, not an NPC, collision body, player controller, production character, or rig. Disable collision and navigation behavior. Allow selection in inspection UI and show scale and orientation. Use original neutral material distinct from production assets. Map object-forward to runtime forward exactly once under shared geometry contract. The eye marker is a reference for camera testing, not an active camera until implemented.

Acceptance: verify total height including both caps, ground contact, label, selectable inspection entity, facing marker, stable anchors and native/browser visibility. Validate parameter relationships with schema and jq invariants. No visual or runtime pass claimed until executed.

## Future modular human ontology

A fictional person instance refers to a versioned appearance variant, rig profile, clothing/accessory configuration, locomotion state and independent simulation identity. Appearance and behavior must remain separable; do not infer behavior or ability from demographic traits.

```mermaid
flowchart TD
  P[Person instance] --> A[Appearance variant]
  P --> B[Behavior state]
  A --> M[Body and head meshes]
  A --> R[Rig profile]
  A --> C[Clothing layers]
  A --> H[Hair and accessories]
  R --> J[Joint and attachment frames]
  C --> J
  H --> J
  B --> L[Locomotion and animation intent]
  L --> R
```

Body, head, hair, clothing, accessories and rig are distinct A01 research branches; dependencies include attachment compatibility, skinning and garment fit. Define rest pose, joint IDs, parent hierarchy, local transforms, coordinate frames, weight normalization, body landmarks and clothing layer/occlusion rules before production rig design. Animation intent maps to compatible clips or procedural controller; do not bake behavior into mesh. Collision/physical representation is separate from display geometry. No specific anatomy ranges, demographic distributions, face-generation strategy or skeleton standard approved yet. C05-01 remains in progress; detailed ontology, reference matrix, numeric distributions and formal production schema are later work. M01 only requires the placeholder.
