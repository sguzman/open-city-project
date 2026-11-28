# Orthographic analytical sedan drawing from two validated reports; not a mesh.
def mm: (.*1000|round);
def txt($x;$y;$s): "<text x=\"\($x)\" y=\"\($y)\" font-size=\"100\" fill=\"#263746\">\($s)</text>";
def poly($pts;$fill): "<polygon points=\"\($pts|map(map(tostring)|join(","))|join(" "))\" fill=\"\($fill)\" stroke=\"#344654\" stroke-width=\"8\"/>";
def line($x1;$y1;$x2;$y2): "<line x1=\"\($x1)\" y1=\"\($y1)\" x2=\"\($x2)\" y2=\"\($y2)\" stroke=\"#8999a4\" stroke-width=\"5\" stroke-dasharray=\"22 18\"/>";
def circle($x;$y;$r): "<circle cx=\"\($x)\" cy=\"\($y)\" r=\"\($r)\" fill=\"#53616a\" stroke=\"#344654\" stroke-width=\"8\"/>";
. as $r | $wheel[0] as $w | ($r.bounds.z[0]|mm) as $z0 | ($r.bounds.z[1]|mm) as $z1 |
($r.bounds.x[1]|mm) as $hw | ($r.bounds.y[1]|mm) as $h | ($r.wheels[0].center[1]|mm) as $rad |
($z1-$z0) as $len | 200 as $x | ($h+650) as $g | ($g+$hw+650) as $center |
"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 \($len+600) \($center+$hw+2200)\">",
"<rect width=\"100%\" height=\"100%\" fill=\"#f8fafb\"/>",
txt(200;160;"Sedan analytical envelope — mm"),
txt($x;340;"Side / length \($len), height \($h), wheel diameter \($rad*2)"),
poly(([$r.body_sections[]|[($x+(.z|mm)-$z0),($g-(.crown_y|mm))]]+[$r.body_sections|reverse[]|[($x+(.z|mm)-$z0),($g-(.sill_y|mm))]]);"#b8c7d0"),
($r.body_sections[]|($x+(.z|mm)-$z0) as $sx|line($sx;($g-$h);$sx;$g)),
($r.axle_centers[]|circle(($x+(.center[2]|mm)-$z0);($g-$rad);$rad)),
txt($x;($g+250);"Uncut envelope; wheelhouse clipping not represented"),
poly(([$r.body_sections[]|[($x+(.z|mm)-$z0),($center-(.shoulder_x|mm))]]+[$r.body_sections|reverse[]|[($x+(.z|mm)-$z0),($center+(.shoulder_x|mm))]]);"#b8c7d0"),
poly(([$r.body_sections[]|[($x+(.z|mm)-$z0),($center-(.crown_x|mm))]]+[$r.body_sections|reverse[]|[($x+(.z|mm)-$z0),($center+(.crown_x|mm))]]);"#dce4e8"),
txt($x;($center+$hw+250);"Plan / max width \($hw*2)"),
($w.loft.sections[3].ring | poly(map([($x+$hw+(.[0]|mm)),($center+$hw+$h+550-(.[1]|mm))]);"#b8c7d0")),
txt(($x+$hw*2+240);($center+$hw+600);"Roof-center ring"),
txt(($x+$hw*2+240);($center+$hw+770);"Six vertices; flat crown"),
"</svg>"

