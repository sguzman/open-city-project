# Sample the proposed leaf surface for analytical tests only; no exported mesh.
. as $p | $report[0].blade_profile.ellipse_k as $k |
($p.fan_opening_deg*3.141592653589793/360) as $alpha |
$p.segment_count as $n | $p.blade_connected_fraction as $c |
(2*$alpha/$n) as $step |
def point($t;$theta;$ridge):
  ($theta|sin) as $s | ($theta|cos) as $q |
  ($p.blade_radial_length/(($q*$q+$k*$s*$s)|sqrt)) as $r |
  [$t*$r*$s,(-$p.droop*$t*$t+$ridge*$p.pleat_amplitude*$t),$t*$r*$q];
def sign($i): if $i%2==0 then 1 else -1 end;
{
  samples:[
    [0,0,0],
    ([$c/2,$c][] as $t | range(0;2*$n+1) as $i |
      point($t;(-$alpha+$step*$i/2);(if $i%2==0 then 0 else sign(($i-1)/2) end))),
    ([($c+1)/2,1][] as $t | ($p.tip_gap_fraction*($t-$c)/(1-$c)) as $gap |
      range(0;$n) as $i | (-$alpha+$step*($i+0.5)) as $mid |
      point($t;($mid-$step/2*(1-$gap));0),
      point($t;$mid;sign($i)),
      point($t;($mid+$step/2*(1-$gap));0))
  ],
  connected_ring_size:(2*$n+1),
  distal_ring_start:(1+2*(2*$n+1)),
  segments:$n,
  reach_bound:$report[0].blade_profile.deformed_reach_bound_m
}
