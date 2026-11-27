def absval: if . < 0 then -. else . end;
. as $p | .facade as $f |
if ((2*$f.pier_width+2*$f.window_width+$f.entrance_bay_width-$p.width)|absval)>1e-9 then error("facade partition mismatch")
elif $f.door_clear_target >= $f.entrance_bay_width or $f.door_height > $f.glazing_top then error("door envelope mismatch")
elif $f.bulkhead_height >= $f.glazing_top or $f.glazing_top >= $f.sign_band_bottom or $f.sign_band_bottom >= $f.sign_band_top or $f.sign_band_top > ($p.height-$p.parapet_height) then error("vertical band mismatch")
elif 2*$p.wall_thickness >= $p.width or 2*$p.wall_thickness >= $p.depth then error("shell wall overlap")
else
  (reduce ([["pier-left",$f.pier_width],["display-left",$f.window_width],["entry",$f.entrance_bay_width],["display-right",$f.window_width],["pier-right",$f.pier_width]][]) as $b
    ({x:(-$p.width/2),bays:[]}; .bays += [{id:$b[0],x_min:.x,x_max:(.x+$b[1])}] | .x += $b[1])) as $partition |
  {bays:$partition.bays,threshold:[0,0,0],sign_center:[0,(($f.sign_band_top+$f.sign_band_bottom)/2),0],roof_elevation:($p.height-$p.parapet_height)}
end
