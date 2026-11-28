# Abstract face incidence only: no vertex coordinates, GLB or production mesh.
def strip($a;$b;$c;$d): [$a,$c,$d],[$a,$d,$b];
.segment_count as $n | (2*$n+1) as $ring | (1+2*$ring) as $distal |
{
  vertex_count:($distal+6*$n),
  faces:[
    (range(0;2*$n) as $i | [0,1+$i,2+$i]),
    (range(0;2*$n) as $i | strip(1+$i;2+$i;1+$ring+$i;2+$ring+$i)),
    (range(0;$n) as $s | range(0;2) as $j |
      (1+$ring+2*$s+$j) as $a | ($distal+3*$s+$j) as $b |
      strip($a;$a+1;$b;$b+1),
      strip($b;$b+1;$b+3*$n;$b+3*$n+1))
  ],
  trunk:{vertices:98,triangles:192},
  petiole:{vertices:74,triangles:144},
  frond_count:.frond_count
}
