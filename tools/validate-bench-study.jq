def absval: if . < 0 then -. else . end;
. as $p |
if (($p.slat_count*$p.slat_width+($p.slat_count-1)*$p.slat_gap-$p.seat_depth)|absval)>1e-9 then error("slat partition mismatch")
elif $p.support_offset+$p.support_width/2 >= $p.width/2 or $p.support_offset <= $p.support_width/2 then error("support outside seat envelope")
elif $p.back_height <= $p.seat_height or $p.back_reach < $p.seat_depth/2 then error("invalid back envelope")
elif ($p.anchor_count-1)*$p.anchor_spacing/2 >= $p.width/2 then error("anchor outside seat envelope")
else {slats:[range(0;$p.slat_count) as $i | {id:("seat-"+($i|tostring)),center:[0,($p.seat_height-$p.slat_thickness/2),(-$p.seat_depth/2+$p.slat_width/2+$i*($p.slat_width+$p.slat_gap))]}], supports:[-$p.support_offset,$p.support_offset],anchors:[range(0;$p.anchor_count) as $i | [($i-($p.anchor_count-1)/2)*$p.anchor_spacing,$p.seat_height,0]]}
end
