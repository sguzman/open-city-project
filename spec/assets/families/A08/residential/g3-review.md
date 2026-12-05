# Residential bounded G3 runtime acceptance

Status: technically accepted for four static exterior instances in the existing R01 combined diagnostic. Not final visual approval, production collision or M02 closure.

## Evidence

- G2 prototype promotion CI 47472445695 passed. Exact combined runtime CI 47521091478 passed native/browser; native job 145677391369 independently logged four bounds, 28 primitives, 16616 triangles and successful nonblank capture. Interface CI 47522911482 passed on d9ca4b1566990df73c4372bed74090e9e1aaa230: 14 imported attachment frames, 42 basis axes, 28 proxy descriptors and 224 transformed corners. Proxy geometry is a descriptor, not a physics collider.
- Dedicated camera CI [47524880106](https://github.com/sguzman/open-city-project/actions/runs/47524880106) passed native/browser on exact head 5dc9c91c131edecf0e52a89e7e40e8bb1bd1df65. Browser evidence [15934653106](https://github.com/sguzman/open-city-project/actions/runs/47524880106/artifacts/15934653106) downloaded and independently checked: ZIP SHA256 475984bb2296c6d0bd3f0d809035c0acfe39313538fceedd33f5be9c21b51dc0, all ZIP CRCs passed. Both original 1024x625 screenshots opened and inspected. Native artifact 15934947422 reported by GitHub; not independently downloaded this turn.

| Capture | Distinct RGB colors | Original PNG SHA256 |
| --- | ---: | --- |
| result-courtyard.png | 6344 | 436fad738b8c43ce0a6f40b4f565534ee49ea0a3e8d33edce4a480eff820980b |
| result-bungalows.png | 7271 | bb37be5d29cfadcfa527b5b62e89ebad23251c49003bec818f3c2f9eb730fad2 |

Actual browser views show two facing apartment wings with open court and visible facade entrances; bungalow roofs, porch columns, doors and windows visible, grounded silhouettes. No obvious gross orientation or placement defect in the captures. Courtyard wings partly cropped, HUD large with missing separator glyphs, flat diagnostic swatches, sparse surroundings; not proof of all surfaces or native visual parity. Retain this scope and defer final palette and landscaping to existing M02 environment/owner gates. No new aesthetic decisions. No dedicated native residential capture, hardware performance, physical collision, door/interior access or owner visual acceptance claimed.

The earlier 90 assets and 40 remaining district boxes retain their verification; total 94 asset instances, 309608 asset triangles, 1612 primitives, eight remaining building placeholders. B12 unchanged. Asset catalog stage remains prototype; this review does not promote to production. Unrelated sedan manufacturing failure persists.

## Handoff

Residential G3 bounded technical work complete. Return to M02 C2/C3 remaining environment/sound obligations and reconcile existing evidence before selecting the next bounded task; no automatic expansion or final palette approval. Batch owner QA at M02-05.
