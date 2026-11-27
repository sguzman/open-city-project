def absval: if . < 0 then -. else . end;
def near($a;$b): (($a-$b)|absval) <= 1e-9;
. as $p |
def top($x;$z): [$x,(-$p.cross_slope*$x),$z];
def edge($z): [top(-$p.width/2;$z),top(0;$z),top($p.width/2;$z)];
def shift($d): map(.[2]+=$d);
def same_edge($a;$b): all(range(0;3); . as $i | all(range(0;3); . as $j | near($a[$i][$j];$b[$i][$j])));
($p.joint_visual_depth < $p.thickness and $p.joint_visual_width < $p.length and $p.joint_visual_width < $p.width and
 (($p.joint_visual_width == 0) == ($p.joint_visual_depth == 0))) as $valid |
if ($valid|not) then error("inconsistent visual joint") else
  [range(0;$p.modules_per_fixture-1) as $i |
    same_edge((edge($p.length)|shift($i*$p.length));(edge(0)|shift(($i+1)*$p.length)))] as $joins |
  if all($joins[];.) then {fixture_modules:$p.modules_per_fixture,join_count:($joins|length),run_length_m:($p.length*$p.modules_per_fixture),crossfall_m:($p.width*$p.cross_slope),near_edge:edge(0),far_edge:edge($p.length)}
  else error("edge profile mismatch") end
end
