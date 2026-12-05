"""Offline inspection of returned private precision ZIP (NumPy/SciPy; no GPU)."""
import hashlib
import io
import json
import sys
import wave
import zipfile
import numpy as np
from scipy.signal import welch
from scipy.ndimage import median_filter

def sha(b):
    return hashlib.sha256(b).hexdigest()

def pcm(b):
    with wave.open(io.BytesIO(b), "rb") as w:
        assert (w.getnchannels(), w.getsampwidth(), w.getframerate()) == (2, 2, 44100)
        return np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, 2)

def metrics(x):
    x = x.astype(np.float64)
    assert np.isfinite(x).all()
    f, p = welch(x, fs=44100, nperseg=16384, axis=0)
    db = 10*np.log10(p.mean(axis=1)+1e-20)
    excess = db-median_filter(db, size=61)
    idx = np.round(np.arange(12,64)*16384/256).astype(int)
    mid = x[44100:-44100]
    patches = mid[:len(mid)//256*256].reshape(-1,256,2)
    phase_ms = (patches**2).mean(axis=(0,2))
    return dict(rms=float(np.sqrt(np.mean(x*x))), peak=float(abs(x).max()),
                grid_db=float(np.mean([max(excess[k-1:k+2]) for k in idx])),
                phase_cv=float(phase_ms.std()/phase_ms.mean()),
                patch_power_pct=float(100*np.mean(patches.mean(axis=0)**2)/np.mean(mid**2)))

def inspect(path):
    names = ["manifest.json", "reference.wav"] + [
        m+"/"+f for m in ("default","fp32") for f in ("result.json","roundtrip.wav","decoded.f32le")]
    with zipfile.ZipFile(path) as z:
        assert sorted(z.namelist()) == sorted(names)
        assert z.testzip() is None
        m=json.loads(z.read("manifest.json"))
        assert m["job"]=="r01-vae-precision-v1" and len(m["results"])==2
        ref=z.read("reference.wav")
        assert sha(ref)==m["reference_sha256"]=="099f58898fb96396b4e54570b1940984ad0a65b150aa8bd313eb1ccfbcf14be9"
        assert m["checkpoint_sha256"]=="ed9cf1b6172f1a8c2921a9560c21109ff3239524563ced9dce6dcdef41e2f515"
        report={"reference":metrics(pcm(ref).astype(np.float64)/32768)}
        arrays=[]
        for mode,r in zip(("default","fp32"),m["results"]):
            assert r["mode"]==mode and json.loads(z.read(mode+"/result.json"))==r
            raw=z.read(mode+"/decoded.f32le")
            wav=z.read(mode+"/roundtrip.wav")
            assert sha(raw)==r["float_sha256"] and sha(wav)==r["wav_sha256"]
            x=np.frombuffer(raw,"<f4").reshape(-1,2).astype(np.float64)
            assert len(x)==r["frames"]
            assert np.array_equal(np.round(x*32768).clip(-32768,32767),pcm(wav))
            report[mode]=metrics(x)
            arrays.append(x)
        a,b=arrays
        report["comparison"]={"residual_rms":float(np.sqrt(np.mean((a-b)**2))),
                             "correlation":float(np.corrcoef(a.ravel(),b.ravel())[0,1])}
        return report

if __name__=="__main__":
    print(json.dumps(inspect(sys.argv[1]),indent=2))
