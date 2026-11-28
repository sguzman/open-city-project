# Analytical boxes only; no mesh generation.
def box($id;$x0;$x1;$y0;$y1;$z0;$z1): {id:$id,min:[$x0,$y0,$z0],max:[$x1,$y1,$z1]};
. as $p | .facade as $f | $report[0] as $r |
($p.width/2) as $w | $p.depth as $d | $p.wall_thickness as $t | $p.parapet_thickness as $pt |
$r.sections.roof_bottom as $rb | $r.sections.roof_top as $rt |
$f.frame_width as $fw | $f.frame_depth as $fd | $r.sections.glazing_z as $gz |
$r.sections.door_rough_x as $dx | $r.sections.door_rough_top as $dy |
[
box("floor";-$w;$w;-$p.floor_thickness;0;-$d;0),
box("roof";-$w;$w;$rb;$rt;-$d;0),
box("rear";-$w;$w;0;$rb;-$d;(-$d+$t)),
box("side-negative";-$w;(-$w+$t);0;$rb;(-$d+$t);-$t),
box("side-positive";($w-$t);$w;0;$rb;(-$d+$t);-$t),
box("parapet-front";-$w;$w;$rt;$p.height;-$pt;0),
box("parapet-rear";-$w;$w;$rt;$p.height;-$d;(-$d+$pt)),
box("parapet-negative";-$w;(-$w+$pt);$rt;$p.height;(-$d+$pt);-$pt),
box("parapet-positive";($w-$pt);$w;$rt;$p.height;(-$d+$pt);-$pt),
($r.bays[] | .id as $id | .x_min as $a | .x_max as $b |
 if ($id|startswith("pier")) then box($id;$a;$b;0;$rb;-$t;0)
 elif ($id|startswith("display")) then
 box($id+"/bulkhead";$a;$b;0;$f.bulkhead_height;-$t;0),
 box($id+"/header";$a;$b;$f.glazing_top;$rb;-$t;0),
 box($id+"/jamb-a";$a;($a+$fw);$f.bulkhead_height;$f.glazing_top;-$fd;0),
 box($id+"/jamb-b";($b-$fw);$b;$f.bulkhead_height;$f.glazing_top;-$fd;0),
 box($id+"/sill";($a+$fw);($b-$fw);$f.bulkhead_height;($f.bulkhead_height+$fw);-$fd;0),
 box($id+"/head";($a+$fw);($b-$fw);($f.glazing_top-$fw);$f.glazing_top;-$fd;0),
 box($id+"/glass";($a+$fw);($b-$fw);($f.bulkhead_height+$fw);($f.glazing_top-$fw);$gz[0];$gz[1])
 else
 box("entry/wall-a";$a;$dx[0];0;$dy;-$t;0),
 box("entry/wall-b";$dx[1];$b;0;$dy;-$t;0),
 box("entry/header";$a;$b;$dy;$rb;-$t;0),
 box("entry/jamb-a";$dx[0];(-$f.door_clear_target/2);0;$dy;-$fd;0),
 box("entry/jamb-b";($f.door_clear_target/2);$dx[1];0;$dy;-$fd;0),
 box("entry/head";(-$f.door_clear_target/2);($f.door_clear_target/2);$f.door_height;$dy;-$fd;0),
 box("entry/leaf";(-$f.door_clear_target/2);($f.door_clear_target/2);0;$f.door_height;$gz[0];$gz[1])
 end)
]
