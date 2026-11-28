# Reject positive-volume intersections (analytical epsilon, not runtime tolerance).
. as $boxes |
if length != 32 or (map(.id)|unique|length)!=32 then error("component count or ID mismatch")
elif any(.[]; . as $b | any(range(0;3); . as $k | $b.max[$k]-$b.min[$k]<=1e-9)) then error("nonpositive component")
elif any(range(0;length); . as $i | any(range($i+1;($boxes|length)); . as $j | all(range(0;3); . as $k | (([$boxes[$i].max[$k],$boxes[$j].max[$k]]|min)-([$boxes[$i].min[$k],$boxes[$j].min[$k]]|max))>1e-9))) then error("positive-volume component overlap")
else {component_count:length,pairs_checked:(length*(length-1)/2),logical_vertices:(length*8),base_triangles:(length*12),bounds:{min:[range(0;3) as $k | map(.min[$k])|min],max:[range(0;3) as $k | map(.max[$k])|max]}}
end
