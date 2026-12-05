"""Inspect private official AE comparison archive without extracting it."""
import hashlib, io, json, sys, wave, zipfile
import numpy as np
from scipy.signal import welch
from scipy.ndimage import median_filter

def sha(x):
    return hashlib.sha256(x).hexdigest()

def pcm(b):
    with wave.open(io.BytesIO(b),"rb") as w:
        assert (w.getnchannels(),w.getsampwidth(),w.getframerate())==(2,2,44100)
        return np.frombuffer(w.readframes(w.getnframes()),"<i2").reshape(-1,2)

def grid(x):
    _,p=welch(x,fs=44100,nperseg=16384,axis=0)
    d=10*np.log10(p.mean(axis=1)+1e-20)
    d-=median_filter(d,61)
    return float(np.mean([max(d[k-1:k+2]) for k in np.arange(12,64)*64]))

def metrics(x):
    mid=x[44100:-44100]
    p=mid[:len(mid)//256*256].reshape(-1,256,2)
    ms=(p**2).mean(axis=(0,2))
    return dict(rms=float(np.sqrt(np.mean(x*x))),peak=float(abs(x).max()),grid_db=grid(x),
                phase_cv=float(ms.std()/ms.mean()),patch_power_pct=float(100*np.mean(p.mean(0)**2)/np.mean(mid**2)))

def inspect(path):
    expected=["manifest.json","reference.wav"]+[m+"/"+f for m in ("comfy","official")
           for f in ("result.json","decoded.f32le","latent.f32le","roundtrip.wav")]
    with zipfile.ZipFile(path) as z:
        assert sorted(z.namelist())==sorted(expected) and z.testzip() is None
        m=json.loads(z.read("manifest.json"))
        assert m["job"]=="r01-vae-official-v1" and len(m["results"])==2
        assert m["checkpoint_sha256"]=="ed9cf1b6172f1a8c2921a9560c21109ff3239524563ced9dce6dcdef41e2f515"
        ref=z.read("reference.wav")
        assert sha(ref)==m["reference_sha256"]=="83c89474b155ff0e3efc4521bbe32ef5a20d024d243fb3ab392b4044f3fd2382"
        x=pcm(ref).astype(np.float64)/32768
        report={"reference":metrics(x)}
        ys=[];ls=[]
        for mode,r in zip(("comfy","official"),m["results"]):
            assert r["mode"]==mode and json.loads(z.read(mode+"/result.json"))==r
            raw,lat,wav=[z.read(mode+"/"+n) for n in ("decoded.f32le","latent.f32le","roundtrip.wav")]
            assert sha(raw)==r["float_sha256"] and sha(lat)==r["latent_sha256"] and sha(wav)==r["wav_sha256"]
            y=np.frombuffer(raw,"<f4").reshape(-1,2).astype(np.float64)
            l=np.frombuffer(lat,"<f4")
            assert len(y)==len(x)==1056768 and l.size==66048 and np.isfinite(y).all() and np.isfinite(l).all()
            assert np.array_equal(np.round(y*32768).clip(-32768,32767),pcm(wav))
            report[mode]=metrics(y)
            ys.append(y);ls.append(l)
        a,b=ys
        d=a-b
        report["pair"]={"latent_equal":bool(np.array_equal(*ls)),"correlation":float(np.corrcoef(a.ravel(),b.ravel())[0,1]),
                        "difference_rms":float(np.sqrt(np.mean(d*d))),"difference_max":float(abs(d).max()),
                        "difference_relative_db":float(20*np.log10(np.sqrt(np.mean(d*d))/np.sqrt(np.mean(a*a))))}
        patches=b[44288:(len(b)-44100)//256*256].reshape(-1,256,2)
        means=np.stack([p.mean(0) for p in np.array_split(patches,6)])
        cut=len(patches)//2
        train,test=patches[:cut].mean(0),patches[cut:]
        res=test-train
        report["heldout"]={"patch_window_rms":np.sqrt(np.mean(means**2,axis=(1,2))).tolist(),
                           "correlations":np.corrcoef(means.reshape(6,-1)).tolist(),
                           "train_test_corr":float(np.corrcoef(train.ravel(),test.mean(0).ravel())[0,1]),
                           "before_grid_db":grid(test.reshape(-1,2)),"after_grid_db":grid(res.reshape(-1,2)),
                           "before_power_pct":float(100*np.mean(test.mean(0)**2)/np.mean(test**2)),
                           "after_power_pct":float(100*np.mean(res.mean(0)**2)/np.mean(res**2))}
        return report
if __name__=="__main__":
    print(json.dumps(inspect(sys.argv[1]),indent=2))
