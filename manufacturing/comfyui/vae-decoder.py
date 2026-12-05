"""Decoder-only mechanism probes using the previously audited official loader."""
import hashlib
import importlib.util
import json
import sys
import wave
from pathlib import Path

def sha(b):
    return hashlib.sha256(b).hexdigest()

def main():
    upstream, checkpoint, reference, dest = map(Path, sys.argv[1:])
    here=Path(__file__).resolve().parent
    cfg=json.loads((here/"jobs/r01-wind-v1/decoder-v1.json").read_text())
    spec=importlib.util.spec_from_file_location("ocp_official",here/"vae-official.py")
    loader=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(loader)
    import torch
    if not torch.cuda.is_available():
        raise RuntimeError("CUDA required")
    device=torch.device("cuda:0")
    torch.backends.cuda.matmul.allow_tf32=False
    torch.backends.cudnn.allow_tf32=False
    if sha(reference.read_bytes())!=cfg["reference_sha256"]:
        raise ValueError("wrong aligned reference")
    with wave.open(str(reference),"rb") as f:
        assert (f.getnchannels(),f.getsampwidth(),f.getframerate(),f.getnframes())==(2,2,44100,1056768)
        pcm=bytearray(f.readframes(f.getnframes()))
    x=torch.frombuffer(pcm,dtype=torch.int16).reshape(1,-1,2).float()/32768
    def raw(t):
        return t.detach().float().cpu().contiguous().numpy().astype("<f4",copy=False).tobytes()
    def save(name,b):
        (dest/name).write_bytes(b)
        return sha(b)
    with torch.inference_mode():
        ae,audit=loader.load_official(upstream,checkpoint,device)
        if not (audit["matched_tensors"]==audit["source_tensors"]==audit["target_tensors"]==244 and not audit["remapped"]):
            raise ValueError("prior exact weight audit did not reproduce")
        assert not ae.training and ae.bottleneck.noise_regularize and ae.bottleneck.noise_augment_dim==0
        torch.manual_seed(418201)
        print("Encoding original aligned reference",flush=True)
        full=ae.encode_audio(x.movedim(-1,1).to(device),chunked=False)
        assert tuple(full.shape)==(1,256,258) and torch.isfinite(full).all()
        fullhash=sha(raw(full))
        print("Full latent SHA256:",fullhash,flush=True)
        offset,n=cfg["offset"],cfg["latent_frames"]
        fixed=full[:,:,offset:offset+n].contiguous()
        latents={"fixed":fixed,"zero":torch.zeros_like(fixed),
                 "constant":fixed.mean(dim=-1,keepdim=True).expand_as(fixed).contiguous()}
        input_hashes={k:save(k+"-latent.f32le",raw(v)) for k,v in latents.items()}
        results=[]
        try:
            for c in cfg["cases"]:
                name=c["id"]
                z=latents[c["latent"]]
                ae.bottleneck.noise_regularize=c["noise"]
                torch.manual_seed(c["seed"])
                print("Decoder-only case:",name,flush=True)
                y=ae.decode_audio(z.clone(),chunked=False)
                assert tuple(y.shape)==(1,2,n*4096) and torch.isfinite(y).all()
                assert sha(raw(z))==input_hashes[c["latent"]]
                data=raw(y[0].T)
                h=save(name+".f32le",data)
                results.append(dict(**c,frames=n*4096,channels=2,rate=44100,
                                    latent_sha256=input_hashes[c["latent"]],float_sha256=h,
                                    rms=float(y.square().mean().sqrt()),peak=float(y.abs().max()),
                                    clipped_samples=int((y.abs()>=1).sum())))
        finally:
            ae.bottleneck.noise_regularize=True
        result=dict(job=cfg["job"],pin=cfg["pin"],checkpoint_sha256=cfg["checkpoint_sha256"],
                    reference_sha256=cfg["reference_sha256"],full_latent_sha256=fullhash,
                    prior_latent_match=fullhash==cfg["prior_latent_sha256"],
                    dtype="torch.float32",device=str(device),torch=str(torch.__version__),
                    cuda=torch.version.cuda,gpu=torch.cuda.get_device_name(device),
                    tf32_matmul=bool(torch.backends.cuda.matmul.allow_tf32),
                    tf32_cudnn=bool(torch.backends.cudnn.allow_tf32),audit=audit,
                    offset=offset,latent_frames=n,latent_sha256=input_hashes,results=results)
        (dest/"manifest.json").write_text(json.dumps(result,indent=2)+"\n")
        print("OCP_AE_DECODER_COMPLETE",json.dumps({"cases":len(results),"prior_latent_match":result["prior_latent_match"]}),flush=True)
if __name__=="__main__":
    main()
