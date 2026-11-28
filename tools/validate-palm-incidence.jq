# Edge incidence and orientation in an abstract indexed disk.
. as $r | .vertex_count as $v |
if any(.faces[]; length!=3 or (unique|length)!=3 or any(.[]; .<0 or .>=$v or floor!=.)) then error("invalid face indices")
elif ([.faces[]|sort]|unique|length)!= (.faces|length) then error("duplicate abstract face")
else
  ([.faces[][]]|unique|length) as $used |
  ([.faces[] as $f | range(0;3) as $i | [$f[$i],$f[($i+1)%3]] | {key:sort,dir:(if .[0]<.[1] then 1 else -1 end)}] | group_by(.key)) as $edges |
  if $used!=$v or any($edges[];length>2 or (length==2 and (map(.dir)|add)!=0)) then error("invalid abstract edge incidence")
  else
    ($edges|length) as $e | ($r.faces|length) as $f |
    ([$edges[]|select(length==1)|.[0].key]) as $boundary |
    if $v-$e+$f!=1 or ([$boundary[][]]|group_by(.)|any(.[];length!=2)) then error("invalid abstract disk boundary")
    else {blade:{vertices:$v,edges:$e,triangles:$f,boundary_edges:($boundary|length),euler:($v-$e+$f)},total:{vertices:($r.trunk.vertices+$r.frond_count*($v+$r.petiole.vertices)),triangles:($r.trunk.triangles+$r.frond_count*($f+$r.petiole.triangles))}}
    end
  end
end
