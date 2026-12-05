import runpy
m=runpy.run_path("manufacturing/comfyui/vae-official.py")
f=m["strict_mapping"]
assert f({"x":(2,)},{"x":(2,)})=={"x":"x"}
assert f({"a.parametrizations.weight.original0":(2,)},{"a.weight_g":(2,)})=={"a.weight_g":"a.parametrizations.weight.original0"}
for s,t in [({"x":(2,)},{"x":(3,)}),({"x":(2,)},{"x":(2,),"y":(2,)}),({"x":(2,),"z":(2,)},{"x":(2,)})]:
    try:
        f(s,t)
    except ValueError:
        pass
    else:
        raise AssertionError("accepted unmatched mapping")
print("OCP_AE_STRICT_MAPPING_PASSED")
