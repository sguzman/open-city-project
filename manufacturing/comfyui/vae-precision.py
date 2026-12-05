"""Private VAE-only probe; executed using the existing ComfyUI Python environment."""
import sys
import os
import json
import wave
import hashlib
import logging
from pathlib import Path

def main():
    if len(sys.argv) != 6:
        raise SystemExit("expected root checkpoint reference output-directory mode")
    root, checkpoint, reference, dest, mode = sys.argv[1:]
    if mode not in ("default", "fp32"):
        raise ValueError("unsupported precision mode")
    root, checkpoint, reference, dest = map(Path, (root, checkpoint, reference, dest))
    # Both isolated processes use the same estimate-based memory loader; no server/custom nodes.
    sys.argv = [sys.argv[0], "--disable-dynamic-vram", "--disable-all-custom-nodes",
                "--offline", "--base-directory", str(dest)]
    if mode == "fp32":
        sys.argv.append("--fp32-vae")
    sys.path.insert(0, str(root))
    logging.basicConfig(level=logging.INFO)
    import comfy.options
    comfy.options.enable_args_parsing()
    import torch
    import comfy.sd
    import comfy.model_management as mm
    from comfy_extras.nodes_audio import vae_decode_audio
    if not torch.cuda.is_available():
        raise RuntimeError("CUDA required for this comparison; no CPU fallback")
    dev = mm.get_torch_device()
    if dev.type != "cuda":
        raise RuntimeError("ComfyUI selected non-CUDA device")
    with wave.open(str(reference), "rb") as f:
        if (f.getnchannels(), f.getsampwidth(), f.getframerate(), f.getnframes()) != (2, 2, 44100, 1058400):
            raise ValueError("unexpected reference format")
        pcm = bytearray(f.readframes(f.getnframes()))
    waveform = torch.frombuffer(pcm, dtype=torch.int16).reshape(1, -1, 2).float() / 32768
    print("Loading only the checkpoint VAE", flush=True)
    with torch.inference_mode():
        _, _, vae, _ = comfy.sd.load_checkpoint_guess_config(str(checkpoint),
            output_model=False, output_clip=False, output_vae=True, output_clipvision=False)
        if vae is None or vae.first_stage_model.__class__.__name__ != "SA3AudioVAE":
            raise RuntimeError("unexpected VAE")
        if mode == "fp32" and vae.vae_dtype != torch.float32:
            raise RuntimeError("fp32 flag did not select float32")
        if vae.device.type != "cuda":
            raise RuntimeError("VAE did not select CUDA")
        print("VAE device:", vae.device, "dtype:", vae.vae_dtype, flush=True)
        torch.manual_seed(418201)
        print("Encoding reference", flush=True)
        latent = vae.encode(waveform)
        print("Decoding reference", flush=True)
        audio = vae_decode_audio(vae, {"samples": latent})
        samples = audio["waveform"].detach().float().cpu()
        if samples.ndim != 3 or samples.shape[:2] != (1, 2) or not torch.isfinite(samples).all():
            raise RuntimeError("invalid decoded audio")
        rate = int(audio["sample_rate"])
        if rate != 44100 or not (23 <= samples.shape[-1] / rate <= 25):
            raise RuntimeError("unexpected decoded duration/rate")
        # Preserve the exact decoded float tensor before PCM conversion.
        raw = samples[0].T.contiguous().numpy().astype("<f4", copy=False).tobytes()
        (dest / "decoded.f32le").write_bytes(raw)
        quantized = samples[0].T.contiguous().mul(32768).round().clamp(-32768, 32767).to(torch.int16)
        with wave.open(str(dest / "roundtrip.wav"), "wb") as f:
            f.setnchannels(2)
            f.setsampwidth(2)
            f.setframerate(rate)
            f.writeframes(quantized.numpy().astype("<i2", copy=False).tobytes())
        source = {}
        for name in ("comfy/sd.py", "comfy/ldm/audio/vae_sa3.py", "comfy/model_management.py", "comfy_extras/nodes_audio.py"):
            data = (root / name).read_bytes()
            source[name] = hashlib.sha256(data).hexdigest()
        result = {
            "mode": mode, "dtype": str(vae.vae_dtype), "device": str(vae.device),
            "torch": str(torch.__version__), "cuda": torch.version.cuda,
            "gpu": torch.cuda.get_device_name(vae.device), "latent_shape": list(latent.shape),
            "latent_dtype": str(latent.dtype), "rate": rate, "channels": 2,
            "frames": samples.shape[-1], "seed": 418201,
            "tf32_matmul": bool(torch.backends.cuda.matmul.allow_tf32),
            "tf32_cudnn": bool(torch.backends.cudnn.allow_tf32),
            "dynamic_vram": False, "source_sha256": source,
            "float_sha256": hashlib.sha256(raw).hexdigest(),
            "wav_sha256": hashlib.sha256((dest / "roundtrip.wav").read_bytes()).hexdigest(),
            "peak": float(samples.abs().max()), "rms": float(samples.square().mean().sqrt()),
            "clipped_samples": int((samples.abs() >= 1).sum())
        }
        (dest / "result.json").write_text(json.dumps(result, indent=2) + "\n")
        print("OCP_VAE_PRECISION_RESULT", json.dumps(result), flush=True)

if __name__ == "__main__":
    main()
