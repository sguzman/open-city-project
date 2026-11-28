def absval: if . < 0 then -. else . end;
. as $p |
if (($p.wheelbase+$p.front_overhang+$p.rear_overhang-$p.length)|absval)>1e-9 then error("longitudinal partition mismatch")
elif ($p.wheelbase/$p.length)<0.54 or ($p.wheelbase/$p.length)>0.63 then error("wheelbase proportion outside study")
elif $p.front_track+$p.tire_width>$p.width or $p.rear_track+$p.tire_width>$p.width then error("nominal tire envelope exceeds body width")
elif $p.front_overhang <= $p.wheel_radius or $p.rear_overhang <= $p.wheel_radius or $p.wheelbase <= 2*$p.wheel_radius then error("wheel longitudinal envelope conflict")
elif $p.ground_clearance >= $p.wheel_radius or $p.height <= 2*$p.wheel_radius then error("vertical envelope conflict")
elif ($p.body_stations|map(.id))!=["tail","rear-axle","rear-cabin","roof-center","front-cabin","front-axle","nose"] or $p.body_stations[0].u!=0 or $p.body_stations[-1].u!=1 or any(range(1;7); . as $i | $p.body_stations[$i].u<=$p.body_stations[$i-1].u) then error("body station order mismatch")
elif ((($p.body_stations[1].u*$p.length)-$p.rear_overhang)|absval)>1e-9 or ((($p.body_stations[5].u*$p.length)-($p.rear_overhang+$p.wheelbase))|absval)>1e-9 then error("body axle station mismatch")
elif any($p.body_stations[]; .shoulder_fraction>=.crown_height_fraction or .shoulder_fraction*$p.height<=$p.ground_clearance) or ($p.body_stations|map(.width_fraction)|max)!=1 or ($p.body_stations|map(.crown_height_fraction)|max)!=1 then error("body section envelope mismatch")
else {
  bounds:{x:[(-$p.width/2),($p.width/2)],y:[0,$p.height],z:[(-$p.wheelbase/2-$p.rear_overhang),($p.wheelbase/2+$p.front_overhang)]},
  body_sections:[$p.body_stations[]|{id,z:(-$p.wheelbase/2-$p.rear_overhang+.u*$p.length),sill_y:$p.ground_clearance,shoulder_x:(.width_fraction*$p.width/2),shoulder_y:(.shoulder_fraction*$p.height),crown_x:(.crown_width_fraction*.width_fraction*$p.width/2),crown_y:(.crown_height_fraction*$p.height)}],
  static_wheel_keepouts:[(["front","rear"][]) as $axle | (if $axle=="front" then $p.front_track else $p.rear_track end) as $track | (if $axle=="front" then $p.wheelbase/2 else -$p.wheelbase/2 end) as $z | ([-1,1][]) as $side | {id:($axle+"-"+(if $side<0 then "right" else "left" end)),min:[($side*$track/2-$p.tire_width/2),0,($z-$p.wheel_radius)],max:[($side*$track/2+$p.tire_width/2),($p.wheel_radius*2),($z+$p.wheel_radius)]}],
  axle_centers:[{id:"front",center:[0,$p.wheel_radius,($p.wheelbase/2)]},{id:"rear",center:[0,$p.wheel_radius,(-$p.wheelbase/2)]}],
  wheels:[(["front","rear"][]) as $axle | (if $axle=="front" then $p.front_track else $p.rear_track end) as $track | (if $axle=="front" then $p.wheelbase/2 else -$p.wheelbase/2 end) as $z | ([-1,1][]) as $side | {id:($axle+"-"+(if $side<0 then "right" else "left" end)),center:[($side*$track/2),$p.wheel_radius,$z],axis:[1,0,0]}]
}
end
