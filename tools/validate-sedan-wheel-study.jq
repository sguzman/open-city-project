# Static analytical tire meridian and exclusion construction; not a mesh generator.
. as $p | $report[0] as $r |
($p.tire_width/2) as $a | $p.wheel_bore_radius as $b | $p.wheel_shoulder_radius as $s |
$p.wheel_tread_half_width as $tw | $p.rim_half_width as $rw | $p.wheel_radius as $rad | $p.static_cutout_clearance as $c |
if $b >= $s or $s >= $rad or $tw >= $a or $rw >= $a then error("invalid static wheel meridian")
elif $p.front_track/2-$a-$c<=0 or $p.rear_track/2-$a-$c<=0 or $p.front_overhang <= $rad+$c or $p.rear_overhang <= $rad+$c or $p.wheelbase <= 2*($rad+$c) or $p.height<=2*$rad+$c then error("invalid static wheelhouse envelope")
else
  {meridian:[[-$a,$b],[-$a,$s],[-$tw,$rad],[$tw,$rad],[$a,$s],[$a,$b]],
   rim:{radius:$b,half_width:$rw,segments:$p.wheel_segments},
   angular_segments:$p.wheel_segments,
   wheel_assemblies:{logical_vertices:(4*(8*$p.wheel_segments+2)),triangles:(4*16*$p.wheel_segments)},
   loft:{logical_vertices:42,triangles:80,sections:[$r.body_sections[]|. as $q|{id,z,ring:[[-($q.shoulder_x*$p.sill_width_fraction),$q.sill_y],[-$q.shoulder_x,$q.shoulder_y],[-$q.crown_x,$q.crown_y],[$q.crown_x,$q.crown_y],[$q.shoulder_x,$q.shoulder_y],[($q.shoulder_x*$p.sill_width_fraction),$q.sill_y]]}]},
   cutouts:[$r.static_wheel_keepouts[] | . as $k | {id,min:[(if .min[0]>0 then .min[0]-$c else -$p.width/2-$c end),(-$c),(.min[2]-$c)],max:[(if .min[0]>0 then $p.width/2+$c else .max[0]+$c end),(.max[1]+$c),(.max[2]+$c)]}]}
end
