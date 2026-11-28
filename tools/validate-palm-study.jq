. as $p |
($p.fan_opening_deg * 3.141592653589793 / 360) as $alpha |
($alpha|sin) as $s | ($alpha|cos) as $c |
($p.blade_span/(2*$s)) as $edge_r |
if $p.base_radius<$p.upper_radius or $p.flare_height>=$p.stem_height-$p.crown_depth then error("invalid taper envelope")
elif $edge_r>$p.blade_radial_length or $p.pleat_amplitude>=$p.blade_radial_length/4 or $p.droop>$p.blade_radial_length then error("invalid blade envelope")
elif ($p.maintenance=="trimmed" and $p.skirt_depth!=0) or ($p.maintenance=="retained-skirt" and ($p.skirt_depth<=0 or $p.skirt_depth>=$p.stem_height-$p.crown_depth-$p.flare_height)) then error("maintenance and skirt mismatch")
else
  (($p.blade_radial_length*$p.blade_radial_length/($edge_r*$edge_r)-$c*$c)/($s*$s)) as $k |
  ($p.droop+$p.pleat_amplitude) as $vertical |
  (($p.blade_radial_length*$p.blade_radial_length+$vertical*$vertical)|sqrt) as $reach |
  if ($p.petiole_length+$reach)>$p.stem_height/5 then error("crown too wide for study silhouette")
  else {ground:[0,0,0],crown:[0,$p.stem_height,0],stem_profile:[{y:0,radius:$p.base_radius},{y:$p.flare_height,radius:($p.upper_radius+($p.base_radius-$p.upper_radius)*0.2)},{y:($p.stem_height-$p.crown_depth),radius:$p.upper_radius},{y:$p.stem_height,radius:$p.upper_radius}],
  blade_profile:{kind:"elliptical-sector-v1",edge_radius_m:$edge_r,ellipse_k:$k,planar_reach_m:$p.blade_radial_length,deformed_reach_bound_m:$reach,
    samples:[range(0;$p.segment_count+1) as $i | (-$alpha+2*$alpha*$i/$p.segment_count) as $theta | ($theta|sin) as $st | ($theta|cos) as $ct | ($p.blade_radial_length / (($ct*$ct+$k*$st*$st)|sqrt)) as $r | {x:($r*$st),z:($r*$ct),radius:$r}]},
  crown_radial_bound_m:($p.upper_radius+$p.petiole_length+$reach),
  frond_anchors:[range(0;$p.frond_count) as $i | {id:("frond-"+($i|tostring)),azimuth_deg:(($i*137.50776405003785) as $a | $a-360*($a/360|floor)),height_m:($p.stem_height-$p.crown_depth*($i/($p.frond_count-1)))}]}
  end
end
