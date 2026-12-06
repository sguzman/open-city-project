"""Carry forward exact prior notices into a review-only current stage, never deploy."""
import hashlib
import json
import pathlib
import sys
import zipfile

def digest(data):
    return hashlib.sha256(data).hexdigest()

def archive(path):
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        names = [n for n in z.namelist() if not n.endswith("/")]
        assert len(names) == len(set(names))
        for n in names:
            p = pathlib.PurePosixPath(n)
            assert not p.is_absolute() and ".." not in p.parts and "\\" not in n
        return {n: z.read(n) for n in names}

def manifest(files, prefix):
    key = prefix + "SHA256SUMS"
    entries = {}
    for line in files[key].decode().splitlines():
        h, n = line.split(None, 1)
        n = n.removeprefix("*").removeprefix("./")
        assert n not in entries
        assert digest(files[prefix+n]) == h, n
        entries[n] = h
    assert set(entries) == {n[len(prefix):] for n in files if n.startswith(prefix) and n != key}
    return entries

prior, current, inventory = map(archive, sys.argv[1:4])
out = pathlib.Path(sys.argv[4])
assert not out.exists()
manifest(prior, "")
old = manifest(prior, "demo/")
prefix = "combined-site/combined/"
new = manifest(current, prefix)
assert "REVIEW-ONLY.txt" in prior and "PROJECT-LICENSE" in prior
assert any(n.startswith("notices/packaged/") for n in prior)
assert any(n.startswith("notices/upstream/") for n in prior)
assert len(old) == 32 and len(new) == 34
# Inventory is the exact previous source scan; preserve its candidate metadata for review.
candidates = [n for n in inventory if n.endswith("/resource-candidates.json")]
assert len(candidates) == 1
delta = {"prior_artifact":15864511558,"current_artifact":16011889924,
         "inventory_artifact":15857136864,"unchanged":sorted(n for n in old.keys() & new.keys() if old[n]==new[n]),
         "changed":sorted(n for n in old.keys() & new.keys() if old[n]!=new[n]),
         "added":sorted(new.keys()-old.keys()),"removed":sorted(old.keys()-new.keys()),
         "old_wasm_sha256":old["combined_bg.wasm"],"new_wasm_sha256":new["combined_bg.wasm"],
         "status":"review-only; binary material delta not yet cleared"}
stage = {n:b for n,b in prior.items() if n.startswith("notices/") or n=="PROJECT-LICENSE"}
stage.update({"demo/"+n[len(prefix):]:b for n,b in current.items() if n.startswith(prefix)})
stage["notices/evidence/r01-package-delta.json"] = (json.dumps(delta,indent=2)+"\n").encode()
stage["notices/evidence/r01-prior-resource-candidates.json"] = inventory[candidates[0]]
stage["REVIEW-ONLY.txt"] = b"REVIEW ONLY: current binary material delta and redistribution approval outstanding. Prior notices are retained, not new clearance.\n"
stage["SHA256SUMS"] = "".join(f"{digest(b)}  ./{n}\n" for n,b in sorted(stage.items())).encode()
manifest(stage, "")
for n,b in stage.items():
    p=out/n
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_bytes(b)
print(json.dumps(delta,indent=2))
print("OCP_R01_NOTICE_DELTA_STAGED",len(stage)-1)
