# Strict clockwise convex polygons in their own 2D coordinate plane.
def cross($a;$b;$c): (($b[0]-$a[0])*($c[1]-$b[1])-($b[1]-$a[1])*($c[0]-$b[0]));
def area2: . as $r | length as $n | [range(0;$n) as $i | $r[$i] as $a | $r[($i+1)%$n] as $b | $a[0]*$b[1]-$b[0]*$a[1]]|add;
def convex_clockwise: . as $r | length as $n |
  $n==6 and (unique|length)==6 and area2 < -1e-9 and
  all(range(0;$n); . as $i | all(range(0;$n); . as $j |
    if $j==$i or $j==(($i+1)%$n) then true
    else cross($r[$i];$r[($i+1)%$n];$r[$j]) < -1e-9 end));
def midpoint($a;$b): [range(0;6) as $i | [range(0;2) as $k | ($a[$i][$k]+$b[$i][$k])/2]];
. as $r |
if (.meridian|convex_clockwise|not) then error("nonconvex or reversed tire meridian")
elif any(.loft.sections[]; (.ring|convex_clockwise|not)) then error("nonconvex or reversed body ring")
elif any(range(0;6); . as $i | (midpoint($r.loft.sections[$i].ring;$r.loft.sections[$i+1].ring)|convex_clockwise|not)) then error("nonconvex midpoint ring")
else {tire_area_m2:(.meridian|area2/(-2)),station_areas_m2:[.loft.sections[]|{id,area:(.ring|area2/(-2))}],midpoints_checked:6} end
