# Analytical palm projections; dimensions in mm, no generated production asset.
def mm: (.*1000|round);
def txt($x;$y;$s): "<text x=\"\($x)\" y=\"\($y)\" font-size=\"140\" fill=\"#263746\">\($s)</text>";
def poly($pts;$color): "<polygon points=\"\($pts|map(map(tostring)|join(","))|join(" "))\" fill=\"\($color)\" stroke=\"#344654\" stroke-width=\"4\"/>";
def line($x1;$y1;$x2;$y2): "<line x1=\"\($x1)\" y1=\"\($y1)\" x2=\"\($x2)\" y2=\"\($y2)\" stroke=\"#526b40\" stroke-width=\"5\"/>";
. as $r | $samples[0] as $s |
($r.crown[1]|mm) as $h | ($r.crown_radial_bound_m|mm) as $bound |
($r.stem_profile[0].radius|mm) as $base | 2000 as $cx | ($h+1000) as $g |
($g+1000) as $detail | 3900 as $fx | 1000 as $fy |
"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 9000 \($detail+1000)\">",
"<rect width=\"100%\" height=\"100%\" fill=\"#f8fafb\"/>",
txt(200;230;"Fan palm — analytical study (mm)"),
txt(200;450;"Stem height \($h), base diameter \($base*2)"),
poly(([$r.stem_profile[]|[($cx-(.radius|mm)),($g-(.y|mm))]]+[$r.stem_profile|reverse[]|[($cx+(.radius|mm)),($g-(.y|mm))]]);"#87735b"),
"<circle cx=\"\($cx)\" cy=\"\($g-$h)\" r=\"\($bound)\" fill=\"none\" stroke=\"#647d47\" stroke-width=\"8\" stroke-dasharray=\"35 25\"/>",
txt(3900;1800;"Crown reach bound \($bound)"),
txt(3900;2000;"\($r.frond_anchors|length) frond anchors"),
txt(3900;2300;"Dashed circle is a bound, not silhouette"),
txt(3900;3100;"Blade tip rays (local XZ), detail scale 2:1"),
($s.samples as $v | $s.segments as $n | $s.distal_ring_start as $start |
 range(0;$n) as $i |
 poly(([[$v[0][0],$v[0][2]],[$v[$start+3*$n+3*$i][0],$v[$start+3*$n+3*$i][2]],[$v[$start+3*$n+3*$i+1][0],$v[$start+3*$n+3*$i+1][2]],[$v[$start+3*$n+3*$i+2][0],$v[$start+3*$n+3*$i+2][2]]]|map([($fx+((.[0]*2)|mm)),($fy+4400-((.[1]*2)|mm))]));"#789458")),
txt(3900;5700;"\($s.segments) sectors; split tips"),
txt(3900;6400;"Petiole centerline (local ZY), 2:1"),
($r.petiole_profile.samples as $a | range(0;($a|length)-1) as $i |
 line(($fx+(($a[$i].z*2)|mm));(8100-(($a[$i].y*2)|mm));($fx+(($a[$i+1].z*2)|mm));(8100-(($a[$i+1].y*2)|mm)))),
txt(200;($g+350);"Ground pivot: 0,0,0"),
"</svg>"

