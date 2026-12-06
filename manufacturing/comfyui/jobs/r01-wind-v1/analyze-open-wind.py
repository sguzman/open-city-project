"""Analyze actual Open wind batch and optional prior SA3 uploads; no downloads."""
import argparse
import hashlib
import io
import json
from pathlib import Path
import zipfile
import numpy as np
import soundfile as sf
from scipy.signal import welch
from scipy.ndimage import median_filter

def sha(b):
    return hashlib.sha256(b).hexdigest()

def pcm(b):
    with sf.SoundFile(io.BytesIO(b)) as f:
        assert (f.samplerate, f.channels, f.subtype) == (44100, 2, "PCM_16")
        return f.read(dtype="int16")

def metrics(raw):
    y=raw.astype(np.float64)/32768
    f,p=welch(y,fs=44100,nperseg=16384,noverlap=8192,axis=0)
    p=p.mean(axis=1)
    db=10*np.log10(p+1e-20)
    d=db-median_filter(db,size=61)
    q=y[44100:-44100]
    out=dict(frames=len(y),rms=float(np.sqrt(np.mean(y*y))),peak=float(np.max(np.abs(y))),
             clips=int(np.count_nonzero((raw==-32768)|(raw==32767))))
    for period in (256,2048):
        blocks=q[:len(q)//period*period].reshape(-1,period,2)
        avg=blocks.mean(axis=0)
        phase=(blocks**2).mean(axis=(0,2))
        k=np.arange(int(np.ceil(2000*period/44100)),int(np.floor(11000*period/44100))+1)
        idx=k*16384//period
        result=dict(grid_db=float(np.mean(np.maximum.reduce([d[idx-1],d[idx],d[idx+1]]))),
                    patch_power_pct=float(100*np.mean(avg**2)/np.mean(blocks**2)),
                    phase_cv=float(phase.std()/phase.mean()))
        if period==2048:
            h=len(blocks)//2
            result["half_template_corr"]=float(np.corrcoef(blocks[:h].mean(axis=0).ravel(),blocks[h:].mean(axis=0).ravel())[0,1])
            result["quarter_power_pct"]=[float(100*np.mean(s.mean(axis=0)**2)/np.mean(s*s)) for s in np.array_split(blocks,4)]
        out[str(period)]=result
    out["bands_pct"]=[float(100*p[(f>=l)&(f<h)].sum()/p.sum()) for l,h in [(0,100),(100,500),(500,2000),(2000,8000),(8000,22051)]]
    return out

def fidelity(ref,raw):
    y=raw.astype(float)/32768
    x=ref[:len(y)].astype(float)/32768
    y=y[44100:-44100]
    x=x[44100:-44100]
    _,a=welch(x,fs=44100,nperseg=16384,axis=0)
    _,b=welch(y,fs=44100,nperseg=16384,axis=0)
    t=np.arange(len(x))/44100
    return dict(corr=float(np.corrcoef(x.ravel(),y.ravel())[0,1]),error_rms=float(np.sqrt(np.mean((x-y)**2))),
                lsd=float(np.sqrt(np.mean((10*np.log10(b+1e-20)-10*np.log10(a+1e-20))**2))),
                tones_db={str(fr):(20*np.log10(np.abs(np.exp(-2j*np.pi*fr*t)@y)/np.abs(np.exp(-2j*np.pi*fr*t)@x))).tolist() for fr in [997,2371]})

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive",type=Path)
    p.add_argument("--prior-dir",type=Path)
    p.add_argument("--listening-dir",type=Path)
    args=p.parse_args()
    data={}
    hashes={}
    with zipfile.ZipFile(args.archive) as z:
        assert z.testzip() is None
        names=z.namelist()
        assert len(names)==6 and len(set(names))==6
        m=json.loads(z.read("manifest.json"))
        assert m["job"]=="r01-stable-open-wind-v1"
        assert [r["file"] for r in m["runs"]]==["io-control.flac","vae-roundtrip.flac","wind-418201.flac","wind-418202.flac"]
        assert set(names)=={"manifest.json","reference.wav",*[r["file"] for r in m["runs"]]}
        for r in [m["reference"],*m["runs"]]:
            b=z.read(r["file"])
            assert sha(b)==r["sha256"]
            key="new-"+Path(r["file"]).stem
            data[key]=pcm(b)
            hashes[key]=sha(b)
            if "frames" in r:
                assert len(data[key])==r["frames"]
    assert np.array_equal(data["new-reference"],data["new-io-control"])
    if args.prior_dir:
        expected={"reference.wav":"099f58898fb96396b4e54570b1940984ad0a65b150aa8bd313eb1ccfbcf14be9","vae-roundtrip.flac":"8a12769890e386275437c619a0eb99df0288e3696a6a8f2f90e62c2cf6f41cfb","wind-418201.flac":"b1b6f8f6d9637ae66e80104290baefe23cf37250eeb95de1334004eb94c6a353","wind-418202.flac":"bad283566c1d22f1a0c1351ccf4e86e64ac41dad1a15f418681a0a753bba654c"}
        for name,digest in expected.items():
            b=(args.prior_dir/name).read_bytes()
            assert sha(b)==digest, "prior file identity mismatch: "+name
            key="old-"+Path(name).stem
            data[key]=pcm(b)
            hashes[key]=digest
        assert np.array_equal(data["new-reference"],data["old-reference"])
    report={"hashes":hashes,"metrics":{k:metrics(v) for k,v in data.items()},
            "unaligned_fidelity":{k:fidelity(data["new-reference"],v) for k,v in data.items() if k.endswith("vae-roundtrip")}}
    if args.listening_dir:
        args.listening_dir.mkdir(parents=True,exist_ok=True)
        report["listening"]={}
        for name in ("wind-418201","wind-418202"):
            y=data["new-"+name].astype(float)/32768
            gain=10**(-26/20)/np.sqrt(np.mean(y*y))
            v=y*gain
            assert np.max(np.abs(v))<1
            dest=args.listening_dir/("stable-open-"+name+"-listening.flac")
            assert not dest.exists()
            sf.write(dest,v,44100,format="FLAC",subtype="PCM_24")
            r,rate=sf.read(dest)
            assert rate==44100 and r.shape==v.shape and np.max(np.abs(r-v))<1e-7
            report["listening"][name]=dict(gain_db=float(20*np.log10(gain)),sha256=sha(dest.read_bytes()),peak=float(np.max(np.abs(r))))
    print(json.dumps(report,indent=2,allow_nan=False))

if __name__=="__main__":
    main()
