# Orthographic specification drawings, not production asset generators.
def mm: (.*1000|round);
def rect($x;$y;$w;$h;$fill): "<rect x=\"\($x)\" y=\"\($y)\" width=\"\($w)\" height=\"\($h)\" fill=\"\($fill)\" stroke=\"#344654\" stroke-width=\"4\"/>";
def svg_text($x;$y;$t): "<text x=\"\($x)\" y=\"\($y)\" font-size=\"48\" fill=\"#263746\">\($t)</text>";
def start($w;$h): "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 \($w) \($h)\">\n<rect width=\"100%\" height=\"100%\" fill=\"#f8fafb\"/>";
def svg_big($x;$y;$t): "<text x=\"\($x)\" y=\"\($y)\" font-size=\"160\" fill=\"#263746\">\($t)</text>";
. as $p |
if .type_id=="A09.road.04" then
  (.width|mm) as $w | (.length|mm) as $l | (.thickness|mm) as $t | (.cross_slope*$w|round) as $drop |
  ($l*.modules_per_fixture) as $total |
  start(($w+400);($total+900)),
  svg_text(100;80;"Sidewalk plan / transverse section — mm"),
  (range(0;$p.modules_per_fixture) as $i | rect(100;(160+$i*$l);$w;$l;"#d5dadd")),
  svg_text(100;($total+240);"Length \($total) / width \($w)"),
  "<polygon points=\"100,\($total+390) \(100+$w),\($total+390+$drop) \(100+$w),\($total+390+$drop+$t) 100,\($total+390+$t)\" fill=\"#d5dadd\" stroke=\"#344654\" stroke-width=\"4\"/>",
  svg_text(100;($total+700);"Thickness \($t) / crossfall \($drop)"),
  "</svg>"
elif .type_id=="A09.furniture.02" then
  (.width|mm) as $w | (.seat_height|mm) as $seat | (.seat_depth|mm) as $depth | (.back_height|mm) as $back |
  (.back_reach|mm) as $reach | (.support_offset|mm) as $offset | (.support_width|mm) as $sw |
  (.slat_thickness|mm) as $st | (.rail_height|mm) as $rh | (.foot_offset|mm) as $foot | (.leg_depth|mm) as $leg |
  (.back_lower_edge|mm) as $low | (.back_slat_height|mm) as $bh | (.back_slat_gap|mm) as $bg | (.back_slat_thickness|mm) as $bt | (.back_upright_depth|mm) as $ud |
  1200 as $g | ($w+350) as $side |
  start(($w+$depth+$reach+750);2200),
  svg_text(100;80;"Bench orthographic study — mm"),
  svg_text(100;160;"Front"),
  ([-1,1][] as $sign | (100+$w/2+$sign*$offset-$sw/2) as $x | rect($x;($g-$back);$sw;($back-$seat+$st);"#85949e"),rect($x;($g-$seat+$st);$sw;$rh;"#85949e"),rect($x;($g-$seat+$st+$rh);$sw;($seat-$st-$rh);"#85949e")),
  (range(0;$p.back_slat_count) as $i | rect(100;($g-$low-$bh-$i*($bh+$bg));$w;$bh;"#b28d64")),
  rect(100;($g-$seat);$w;$st;"#b28d64"),
  svg_text(100;1320;"Width \($w) / height \($back) / lower gap \($low-$seat)"),
  svg_text($side;160;"Side"),
  rect($side;($g-$seat+$st);($reach+$depth/2);$rh;"#85949e"),
  ([-1,1][] as $sign | rect(($side+$reach+$sign*$foot-$leg/2);($g-$seat+$st+$rh);$leg;($seat-$st-$rh);"#85949e")),
  rect($side;($g-$back);$ud;($back-$seat+$st);"#85949e"),
  (range(0;$p.back_slat_count) as $i | rect(($side+$ud);($g-$low-$bh-$i*($bh+$bg));$bt;$bh;"#b28d64")),
  rect(($side+$reach-$depth/2);($g-$seat);$depth;$st;"#b28d64"),
  svg_text($side;1320;"Seat depth \($depth)"),
  svg_text(100;1440;"Plan"),
  (range(0;$p.slat_count) as $i | rect(100;(1500+$i*(($p.slat_width|mm)+($p.slat_gap|mm)));$w;($p.slat_width|mm);"#b28d64")),
  "</svg>"
elif .type_id=="A08.commercial.01" then
  (.width|mm) as $w | (.depth|mm) as $d | (.height|mm) as $h |
  (.wall_thickness|mm) as $t | (.parapet_height|mm) as $ph |
  (.parapet_thickness|mm) as $pt | (.roof_thickness|mm) as $rt |
  (.floor_thickness|mm) as $ft | (.facade|map_values(mm)) as $f |
  ($h-$ph) as $roof | ($roof-$rt) as $rb |
  200 as $x | ($d+900) as $px | ($h+700) as $g | (2*$h+1600) as $sg |
  ($g+1100) as $py |
  start(($px+$w+400);([$sg+$ft+400,$py+$d+400]|max)),
  svg_big(200;250;"Storefront orthographic study — dimensions in mm"),
  svg_big($x;520;"Front elevation / width \($w), height \($h)"),
  rect($x;($g-$h);$w;$h;"#ded5c3"),
  rect($x;($g-$h);$w;$ph;"#b9b2a7"),
  ([$x+$f.pier_width,$x+$f.pier_width+$f.window_width+$f.entrance_bay_width][] as $wx |
    rect($wx;($g-$f.glazing_top);$f.window_width;($f.glazing_top-$f.bulkhead_height);"#84949e"),
    rect(($wx+$f.frame_width);($g-$f.glazing_top+$f.frame_width);($f.window_width-2*$f.frame_width);($f.glazing_top-$f.bulkhead_height-2*$f.frame_width);"#708b99")),
  rect(($x+$w/2-$f.door_clear_target/2-$f.frame_width);($g-$f.door_height-$f.frame_width);($f.door_clear_target+2*$f.frame_width);($f.door_height+$f.frame_width);"#84949e"),
  rect(($x+$w/2-$f.door_clear_target/2);($g-$f.door_height);$f.door_clear_target;$f.door_height;"#708b99"),
  rect(($x+$f.pier_width);($g-$f.sign_band_top);($w-2*$f.pier_width);($f.sign_band_top-$f.sign_band_bottom);"#b9b2a7"),
  rect($x;$g;$w;$ft;"#adb6bc"),
  svg_big($x;($g+350);"Door field \($f.door_clear_target) × \($f.door_height); display bay \($f.window_width)"),
  svg_big($x;($sg-$h-180);"Longitudinal section through end pier / depth \($d)"),
  rect($x;$sg;$d;$ft;"#adb6bc"),
  rect($x;($sg-$rb);$t;$rb;"#ded5c3"),
  rect(($x+$d-$t);($sg-$rb);$t;$rb;"#ded5c3"),
  rect($x;($sg-$roof);$d;$rt;"#adb6bc"),
  rect($x;($sg-$h);$pt;$ph;"#b9b2a7"),
  rect(($x+$d-$pt);($sg-$h);$pt;$ph;"#b9b2a7"),
  svg_big(($x+500);($sg-$rb+380);"Roof underside \($rb); slab \($rt)"),
  svg_big(($x+500);($sg-350);"Floor \($ft); wall \($t); closed exterior study"),
  svg_big($px;($py-180);"Wall footprint plan / \($w) × \($d)"),
  rect($px;$py;$w;$d;"#eef1f3"),
  rect($px;$py;$w;$t;"#ded5c3"),
  rect($px;($py+$d-$t);$w;$t;"#ded5c3"),
  rect($px;($py+$t);$t;($d-2*$t);"#ded5c3"),
  rect(($px+$w-$t);($py+$t);$t;($d-2*$t);"#ded5c3"),
  svg_big($px;($py+$d+250);"Frontage at lower edge; footprint only"),
  "</svg>"
else error("unsupported schematic type") end
