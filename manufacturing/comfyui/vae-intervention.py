"""Reversible decoder interventions, same official loader and fixed latent."""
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
    cfg=json.loads((here/"jobs/r01-wind-v1/intervention-v1.json").read_text())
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
        # Identify the exact last learned patch mapping, not an arbitrary layer.
        block=ae.decoder.layers[-1]
        mapping=block.mapping
        if not isinstance(mapping,torch.nn.Conv1d) or mapping.out_channels!=512 or tuple(mapping.kernel_size)!=(3,) or mapping.bias is None or tuple(mapping.bias.shape)!=(512,):
            raise ValueError("unexpected decoder patch mapping")
        if block.stride!=16 or block.chunk_size!=32 or not block.chunk_midpoint_shift:
            raise ValueError("unexpected decoder chunk geometry")
        bias=mapping.bias.detach().clone()
        bias_hash=save("mapping-bias.f32le",raw(bias))
        # Weight fingerprints before/after all temporary changes, including buffers.
        def fingerprint():
            h=hashlib.sha256()
            for name,t in sorted(ae.state_dict().items()):
                h.update(name.encode()+b"\\0")
                h.update(str(tuple(t.shape)).encode()+b"\\0")
                h.update(raw(t))
            return h.hexdigest()
        before=fingerprint()
        results=[]
        try:
            for c in cfg["cases"]:
                name=c["id"]
                z=latents[c["latent"]]
                ae.bottleneck.noise_regularize=False
                torch.manual_seed(c["seed"])
                mode=c["mode"]
                print("Decoder intervention:",name,flush=True)
                left=2 if mode=="even-guard" else 1 if mode=="odd-guard" else 0
                right=cfg["guard_total"]-left if left else 0
                if left:
                    if c["latent"]=="fixed":
                        inp=full[:,:,offset-left:offset+n+right].contiguous()
                    else:
                        inp=z[:,:,:1].expand(1,256,n+left+right).contiguous()
                    assert torch.equal(inp[:,:,left:left+n],z)
                else:
                    inp=z.clone()
                try:
                    if mode=="bias-zero":
                        mapping.bias.zero_()
                    y=ae.decode_audio(inp,chunked=False)
                    assert tuple(y.shape)==(1,2,(n+left+right)*4096)
                    y=y[:,:,left*4096:(left+n)*4096].contiguous()
                finally:
                    mapping.bias.copy_(bias)
                assert tuple(y.shape)==(1,2,n*4096) and torch.isfinite(y).all()
                assert sha(raw(z))==input_hashes[c["latent"]]
                data=raw(y[0].T)
                h=save(name+".f32le",data)
                results.append(dict(**c,left_guard=left,right_guard=right,frames=n*4096,channels=2,rate=44100,
                                    latent_sha256=input_hashes[c["latent"]],float_sha256=h,
                                    rms=float(y.square().mean().sqrt()),peak=float(y.abs().max()),
                                    clipped_samples=int((y.abs()>=1).sum())))
        finally:
            ae.bottleneck.noise_regularize=True
        after=fingerprint()
        assert before==after and torch.equal(mapping.bias,bias)
        result=dict(mapping_bias_sha256=bias_hash,weights_before_sha256=before,weights_after_sha256=after,
                    prior_fixed_match=input_hashes["fixed"]==cfg["prior_fixed_sha256"],
                    prior_fixed_output_match=results[0]["float_sha256"]==cfg["prior_fixed_output_sha256"],
                    job=cfg["job"],pin=cfg["pin"],checkpoint_sha256=cfg["checkpoint_sha256"],
                    reference_sha256=cfg["reference_sha256"],full_latent_sha256=fullhash,
                    prior_latent_match=fullhash==cfg["prior_latent_sha256"],
                    dtype="torch.float32",device=str(device),torch=str(torch.__version__),
                    cuda=torch.version.cuda,gpu=torch.cuda.get_device_name(device),
                    tf32_matmul=bool(torch.backends.cuda.matmul.allow_tf32),
                    tf32_cudnn=bool(torch.backends.cudnn.allow_tf32),audit=audit,
                    offset=offset,latent_frames=n,latent_sha256=input_hashes,results=results)
        (dest/"manifest.json").write_text(json.dumps(result,indent=2)+"\n")
        print("OCP_AE_INTERVENTION_COMPLETE",json.dumps({"cases":len(results),"prior_latent_match":result["prior_latent_match"]}),flush=True)
if __name__=="__main__":
    main()
