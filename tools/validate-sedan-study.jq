def absval: if . < 0 then -. else . end;
. as $p |
if (($p.wheelbase+$p.front_overhang+$p.rear_overhang-$p.length)|absval)>1e-9 then error("longitudinal partition mismatch")
elif ($p.wheelbase/$p.length)<0.54 or ($p.wheelbase/$p.length)>0.63 then error("wheelbase proportion outside study")
elif $p.front_track+$p.tire_width>$p.width or $p.rear_track+$p.tire_width>$p.width then error("nominal tire envelope exceeds body width")
elif $p.front_overhang <= $p.wheel_radius or $p.rear_overhang <= $p.wheel_radius or $p.wheelbase <= 2*$p.wheel_radius then error("wheel longitudinal envelope conflict")
elif $p.ground_clearance >= $p.wheel_radius or $p.height <= 2*$p.wheel_radius then error("vertical envelope conflict")
else {
  bounds:{x:[(-$p.width/2),($p.width/2)],y:[0,$p.height],z:[(-$p.wheelbase/2-$p.rear_overhang),($p.wheelbase/2+$p.front_overhang)]},
  axle_centers:[{id:"front",center:[0,$p.wheel_radius,($p.wheelbase/2)]},{id:"rear",center:[0,$p.wheel_radius,(-$p.wheelbase/2)]}],
  wheels:[(["front","rear"][]) as $axle | (if $axle=="front" then $p.front_track else $p.rear_track end) as $track | (if $axle=="front" then $p.wheelbase/2 else -$p.wheelbase/2 end) as $z | ([-1,1][]) as $side | {id:($axle+"-"+(if $side<0 then "right" else "left" end)),center:[($side*$track/2),$p.wheel_radius,$z],axis:[1,0,0]}]
}
end
