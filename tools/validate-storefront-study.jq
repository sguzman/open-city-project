def absval: if . < 0 then -. else . end;
. as $p | .facade as $f |
if ((2*$f.pier_width+2*$f.window_width+$f.entrance_bay_width-$p.width)|absval)>1e-9 then error("facade partition mismatch")
elif $f.door_clear_target >= $f.entrance_bay_width or $f.door_height > $f.glazing_top then error("door envelope mismatch")
elif $f.bulkhead_height >= $f.glazing_top or $f.glazing_top >= $f.sign_band_bottom or $f.sign_band_bottom >= $f.sign_band_top or $f.sign_band_top > ($p.height-$p.parapet_height) then error("vertical band mismatch")
elif 2*$p.wall_thickness >= $p.width or 2*$p.wall_thickness >= $p.depth then error("shell wall overlap")
elif $f.door_clear_target+2*$f.frame_width >= $f.entrance_bay_width or $f.door_height+$f.frame_width >= $f.glazing_top or 2*$f.frame_width >= $f.window_width or 2*$f.frame_width >= $f.glazing_top-$f.bulkhead_height then error("frame aperture mismatch")
elif $f.glazing_recess+$f.glazing_thickness > $f.frame_depth or $f.frame_depth > $p.wall_thickness then error("frame depth mismatch")
elif $p.parapet_thickness > $p.wall_thickness or $p.floor_thickness >= $f.bulkhead_height or $p.height-$p.parapet_height-$p.roof_thickness <= $f.glazing_top then error("shell section mismatch")
else
  (reduce ([["pier-left",$f.pier_width],["display-left",$f.window_width],["entry",$f.entrance_bay_width],["display-right",$f.window_width],["pier-right",$f.pier_width]][]) as $b
    ({x:(-$p.width/2),bays:[]}; .bays += [{id:$b[0],x_min:.x,x_max:(.x+$b[1])}] | .x += $b[1])) as $partition |
  {bays:$partition.bays,sections:{roof_top:($p.height-$p.parapet_height),roof_bottom:($p.height-$p.parapet_height-$p.roof_thickness),floor_bottom:(-$p.floor_thickness),glazing_z:[(-$f.glazing_recess-$f.glazing_thickness),(-$f.glazing_recess)],door_rough_x:[(-$f.door_clear_target/2-$f.frame_width),($f.door_clear_target/2+$f.frame_width)],door_rough_top:($f.door_height+$f.frame_width)},display_clear:[($partition.bays[]|select(.id|startswith("display")))|{x_min:(.x_min+$f.frame_width),x_max:(.x_max-$f.frame_width),y_min:($f.bulkhead_height+$f.frame_width),y_max:($f.glazing_top-$f.frame_width)}],threshold:[0,0,0],sign_center:[0,(($f.sign_band_top+$f.sign_band_bottom)/2),0],roof_elevation:($p.height-$p.parapet_height)}
end
