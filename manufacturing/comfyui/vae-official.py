"""Compare installed ComfyUI and pinned official AE modules, no model download."""
import hashlib
import json
import logging
import sys
import types
import wave
from pathlib import Path

def strict_mapping(source, target):
    """One-to-one map; exact names first, then explicit known wrapper/weight-norm aliases."""
    mapped = {}
    for name, shape in source.items():
        options = {name}
        parts = name.split(".")
        # Official loader permits removing a single wrapper component.
        options.update(".".join(parts[:i]+parts[i+1:]) for i in range(1,len(parts)))
        for k in tuple(options):
            for old, new in ((".parametrizations.weight.original0",".weight_g"),
                             (".parametrizations.weight.original1",".weight_v")):
                if old in k:
                    options.add(k.replace(old,new))
                if new in k:
                    options.add(k.replace(new,old))
        if name in target and shape == target[name]:
            choices=[name]
        else:
            choices=sorted(k for k in options if k in target and shape==target[k])
        if len(choices)!=1 or choices[0] in mapped:
            raise ValueError("unmatched/ambiguous/duplicate AE tensor: "+name+" -> "+str(choices))
        mapped[choices[0]]=name
    missing=set(target)-set(mapped)
    if missing:
        raise ValueError("missing AE tensors: "+str(sorted(missing)))
    return mapped

def main():
    root, upstream, checkpoint, reference, dest, mode = sys.argv[1:]
    root, upstream, checkpoint, reference, dest=map(Path,(root,upstream,checkpoint,reference,dest))
    if mode not in ("comfy","official"):
        raise ValueError("bad case")
    sys.argv=[sys.argv[0],"--disable-dynamic-vram","--fp32-vae","--disable-all-custom-nodes","--offline","--base-directory",str(dest)] if mode=="comfy" else [sys.argv[0]]
    logging.basicConfig(level=logging.INFO)
    if mode=="comfy":
        sys.path.insert(0,str(root))
        import comfy.options
        comfy.options.enable_args_parsing()
    import torch
    from safetensors import safe_open
    if not torch.cuda.is_available():
        raise RuntimeError("CUDA required")
    torch.backends.cuda.matmul.allow_tf32=False
    torch.backends.cudnn.allow_tf32=False
    device=torch.device("cuda:0")
    with wave.open(str(reference),"rb") as f:
        assert (f.getnchannels(),f.getsampwidth(),f.getframerate(),f.getnframes())==(2,2,44100,1056768)
        pcm=bytearray(f.readframes(f.getnframes()))
    x=torch.frombuffer(pcm,dtype=torch.int16).reshape(1,-1,2).float()/32768
    audit={}
    with torch.inference_mode():
        if mode=="comfy":
            import comfy.sd
            # Reassert after Comfy imports set backend flags.
            torch.backends.cuda.matmul.allow_tf32=False
            torch.backends.cudnn.allow_tf32=False
            _,_,ae,_=comfy.sd.load_checkpoint_guess_config(str(checkpoint),output_model=False,output_clip=False,output_vae=True,output_clipvision=False)
            assert ae.first_stage_model.__class__.__name__=="SA3AudioVAE" and ae.vae_dtype==torch.float32 and ae.device==device
            torch.manual_seed(418201)
            print("ComfyUI encode",flush=True)
            latent=ae.encode(x)
            print("ComfyUI decode",flush=True)
            audio=ae.decode(latent).movedim(-1,1)
            audit={"loader":"installed ComfyUI","source_sha256":{n:hashlib.sha256((root/n).read_bytes()).hexdigest() for n in ("comfy/sd.py","comfy/ldm/audio/vae_sa3.py","comfy/model_management.py")}}
        else:
            # Import official AE modules without package __init__ (which eagerly imports
            # the entire text/diffusion stack). No upstream module contents modified.
            pkg=types.ModuleType("stable_audio_3")
            pkg.__path__=[str(upstream/"stable_audio_3")]
            pkg.__package__="stable_audio_3"
            sys.modules["stable_audio_3"]=pkg
            from stable_audio_3.models.autoencoders import AudioAutoencoder,SAMEEncoder,SAMEDecoder
            from stable_audio_3.models.pretransforms import PatchedPretransform
            from stable_audio_3.models.bottleneck import SoftNormBottleneck
            # Explicit Small SFX architecture hypothesis from ComfyUI v0.43.0 detection.
            # Exact tensor coverage is mandatory, not permissive official copying.
            common=dict(channels=128,c_mults=[6],strides=[16],latent_dim=256,
                        transformer_depths=[6],sliding_window=None,chunk_size=32,
                        chunk_midpoint_shift=True,variable_stride=True,differential=True,
                        dyt=True,dim_heads=64,ff_mult=3,mapping_bias=True)
            ae=AudioAutoencoder(SAMEEncoder(in_channels=512,conv_mapping=False,**common),
                SAMEDecoder(out_channels=512,conv_mapping=True,sinusoidal_blocks=[0],**common),
                latent_dim=256,downsampling_ratio=4096,sample_rate=44100,io_channels=2,
                pretransform=PatchedPretransform(channels=2,patch_size=256),
                bottleneck=SoftNormBottleneck(dim=256,noise_augment_dim=0,noise_regularize=True,auto_scale=True,freeze=True),
                soft_clip=False)
            target=ae.state_dict()
            prefix="pretransform.model."
            with safe_open(str(checkpoint),framework="pt",device="cpu") as f:
                keys=[k for k in f.keys() if k.startswith(prefix)]
                if not keys:
                    raise ValueError("missing expected AE prefix; refuse approximate weights")
                source={k[len(prefix):]:tuple(f.get_slice(k).get_shape()) for k in keys}
                mapping=strict_mapping(source,{k:tuple(v.shape) for k,v in target.items()})
                weights={k:f.get_tensor(prefix+v) for k,v in mapping.items()}
                if any(not torch.isfinite(v).all() for v in weights.values()):
                    raise ValueError("nonfinite checkpoint tensor")
                ae.load_state_dict(weights,strict=True)
                audit={"loader":"official AE modules","matched_tensors":len(mapping),
                       "source_tensors":len(source),"target_tensors":len(target),
                       "remapped":{k:v for k,v in mapping.items() if k!=v}}
                del weights,target
            ae.to(device=device,dtype=torch.float32).eval().requires_grad_(False)
            torch.manual_seed(418201)
            print("Official encode",flush=True)
            latent=ae.encode_audio(x.movedim(-1,1).to(device),chunked=False)
            print("Official decode",flush=True)
            audio=ae.decode_audio(latent,chunked=False)
        latent=latent.detach().float().cpu().contiguous()
        audio=audio.detach().float().cpu()
        assert tuple(latent.shape)==(1,256,258) and torch.isfinite(latent).all()
        assert tuple(audio.shape)==(1,2,1056768) and torch.isfinite(audio).all()
        # Same ComfyUI output guard on both implementations; save native float separately.
        raw=audio[0].T.contiguous().numpy().astype("<f4",copy=False).tobytes()
        (dest/"decoded.f32le").write_bytes(raw)
        lat=latent.numpy().astype("<f4",copy=False).tobytes()
        (dest/"latent.f32le").write_bytes(lat)
        pcm=audio[0].T.contiguous().mul(32768).round().clamp(-32768,32767).to(torch.int16)
        with wave.open(str(dest/"roundtrip.wav"),"wb") as w:
            w.setnchannels(2);w.setsampwidth(2);w.setframerate(44100)
            w.writeframes(pcm.numpy().astype("<i2",copy=False).tobytes())
        result=dict(mode=mode,dtype="torch.float32",device=str(device),torch=str(torch.__version__),
            cuda=torch.version.cuda,gpu=torch.cuda.get_device_name(device),frames=1056768,
            rate=44100,channels=2,latent_shape=list(latent.shape),seed=418201,
            tf32_matmul=bool(torch.backends.cuda.matmul.allow_tf32),tf32_cudnn=bool(torch.backends.cudnn.allow_tf32),
            rms=float(audio.square().mean().sqrt()),peak=float(audio.abs().max()),audit=audit,
            float_sha256=hashlib.sha256(raw).hexdigest(),latent_sha256=hashlib.sha256(lat).hexdigest(),
            wav_sha256=hashlib.sha256((dest/"roundtrip.wav").read_bytes()).hexdigest())
        (dest/"result.json").write_text(json.dumps(result,indent=2)+"\n")
        print("OCP_AE_COMPARE_RESULT",json.dumps(result),flush=True)

if __name__=="__main__":
    main()
