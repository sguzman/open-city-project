def absval: if . < 0 then -. else . end;
. as $p |
if (($p.slat_count*$p.slat_width+($p.slat_count-1)*$p.slat_gap-$p.seat_depth)|absval)>1e-9 then error("slat partition mismatch")
elif $p.support_offset+$p.support_width/2 >= $p.width/2 or $p.support_offset <= $p.support_width/2 then error("support outside seat envelope")
elif $p.back_height <= $p.seat_height or $p.back_reach < $p.seat_depth/2 then error("invalid back envelope")
elif ($p.anchor_count-1)*$p.anchor_spacing/2 >= $p.width/2 then error("anchor outside seat envelope")
elif $p.foot_offset+$p.leg_depth/2>$p.seat_depth/2 or $p.foot_offset<=$p.leg_depth/2 or $p.rail_height+$p.slat_thickness>=$p.seat_height then error("invalid frame envelope")
elif (($p.back_lower_edge+$p.back_slat_count*$p.back_slat_height+($p.back_slat_count-1)*$p.back_slat_gap-$p.back_height)|absval)>1e-9 or $p.back_lower_edge<=$p.seat_height then error("back partition mismatch")
elif $p.back_reach-$p.back_slat_thickness-$p.back_upright_depth<$p.seat_depth/2 then error("back support clearance")
else {frame:{rear_extensions:[[-$p.support_offset,$p.support_offset][] as $x | {min:[$x-$p.support_width/2,($p.seat_height-$p.slat_thickness-$p.rail_height),-$p.back_reach],max:[$x+$p.support_width/2,($p.seat_height-$p.slat_thickness),(-$p.seat_depth/2)]}],uprights:[[-$p.support_offset,$p.support_offset][] as $x | {min:[$x-$p.support_width/2,($p.seat_height-$p.slat_thickness),-$p.back_reach],max:[$x+$p.support_width/2,$p.back_height,(-$p.back_reach+$p.back_upright_depth)]}],rail_top:($p.seat_height-$p.slat_thickness),rail_bottom:($p.seat_height-$p.slat_thickness-$p.rail_height),feet:[[-$p.support_offset,0,-$p.foot_offset],[-$p.support_offset,0,$p.foot_offset],[$p.support_offset,0,-$p.foot_offset],[$p.support_offset,0,$p.foot_offset]]},
back_slats:[range(0;$p.back_slat_count) as $i | {id:("back-"+($i|tostring)),center:[0,($p.back_lower_edge+$p.back_slat_height/2+$i*($p.back_slat_height+$p.back_slat_gap)),(-$p.back_reach+$p.back_upright_depth+$p.back_slat_thickness/2)]}],
slats:[range(0;$p.slat_count) as $i | {id:("seat-"+($i|tostring)),center:[0,($p.seat_height-$p.slat_thickness/2),(-$p.seat_depth/2+$p.slat_width/2+$i*($p.slat_width+$p.slat_gap))]}], supports:[-$p.support_offset,$p.support_offset],anchors:[range(0;$p.anchor_count) as $i | [($i-($p.anchor_count-1)/2)*$p.anchor_spacing,$p.seat_height,0]]}
end
