# Check sampled face projections and static envelope, not actual render mesh.
def norm2: map(.*.)|add;
def dy($a;$b;$c): (($b[2]-$a[2])*($c[0]-$a[0])-($b[0]-$a[0])*($c[2]-$a[2]));
. as $r | $incidence[0] as $i |
if (.samples|length)!=$i.vertex_count or .samples[0]!=[0,0,0] then error("blade sample count or root mismatch")
elif any(.samples[]; norm2 > ($r.reach_bound+1e-9)*($r.reach_bound+1e-9)) then error("blade exceeds reach bound")
else
  ([$i.faces[]|dy($r.samples[.[0]];$r.samples[.[1]];$r.samples[.[2]])]|min) as $min |
  ([range(0;2) as $ring | range(0;$r.segments-1) as $s |
    ($r.distal_ring_start+3*$r.segments*$ring+3*$s+2) as $a |
    [range(0;3) as $k | $r.samples[$a+1][$k]-$r.samples[$a][$k]]|norm2|sqrt]|min) as $gap |
  if $min<=1e-10 then error("nonpositive projected blade face")
  elif $gap<=1e-9 then error("collapsed distal gap")
  else {samples:($r.samples|length),faces_checked:($i.faces|length),minimum_projected_double_area_m2:$min,minimum_distal_gap_m:$gap,max_reach_m:([.samples[]|norm2|sqrt]|max)}
  end
end
