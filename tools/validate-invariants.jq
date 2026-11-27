# Cross-document invariants. JSON Schema validation is a separate first pass.
def require($ok; $message): if $ok then . else error($message) end;
def unique_ids: map(.id) | length == (unique | length);
def has_id($xs; $id): any($xs[]; .id == $id);
def overlap($a;$b):
  $a[0] < $b[0]+$b[2] and $b[0] < $a[0]+$a[2] and
  $a[1] < $b[1]+$b[3] and $b[1] < $a[1]+$a[3];
def in_extent($b;$e): $b[0]+$b[2] <= $e[0] and $b[1]+$b[3] <= $e[1];
def connected($r):
  reduce range(0;($r.nodes|length)) as $i
    ([$r.nodes[0].id];
     reduce $r.roads[] as $edge (.;
       if (index($edge.from) != null or index($edge.to) != null)
       then (. + [$edge.from,$edge.to] | unique) else . end))
  | length == ($r.nodes|length);
$registry[0] as $p | $catalog[0] as $a | $region[0] as $r | $ontology[0] as $o |
($p.campaigns+$p.milestones) as $work |
($a.families | map(.branches[]) ) as $branches |
($branches | map(.types[])) as $types |
($r.zones+$r.parcels) as $areas |
$r.coordinate_system.extent as $extent |
null
| require(($work|unique_ids) and ($p.creativeDecisions|unique_ids); "duplicate project ID")
| require(([$work[].tasks[]]|unique_ids); "duplicate task ID")
| require(all($work[]; . as $w | all(.tasks[]; .id|startswith($w.id+"-"))); "task parent mismatch")
| require(all($p.milestones[].dependencies[]; . as $id | has_id($p.campaigns;$id)); "unknown campaign dependency")
| require(($a.families+$branches+$types|unique_ids); "duplicate asset ID")
| require(all($a.families[]; . as $f | all(.campaigns[]; . as $id | has_id($p.campaigns;$id)) and all(.branches[]; . as $b | ($b.id|startswith($f.id+".")) and all(.types[]; .id|startswith($b.id+".")))); "asset parent or campaign mismatch")
| require(($p.assetProgram.families == [$a.families[] | {id,title,campaigns,branches:[.branches[]|{id,title,status,typeCount:(.types|length)}]}]); "dashboard asset projection differs from catalog")
| require(($o.classes|unique_ids); "duplicate world class")
| require(($r.nodes+$r.roads+$r.zones+$r.parcels+$r.places+$r.expansion_ports|unique_ids); "duplicate region ID")
| require(all($r.nodes[]; .x <= $extent[0] and .y <= $extent[1]); "road node outside extent")
| require(all($areas[]; in_extent(.bounds;$extent)); "zone/parcel outside extent")
| require(all(range(0;($areas|length)); . as $i | all(range($i+1;($areas|length)); . as $j | overlap($areas[$i].bounds;$areas[$j].bounds)|not)); "overlapping zone/parcel")
| require(all($r.roads[]; . as $e | $e.from != $e.to and has_id($r.nodes;$e.from) and has_id($r.nodes;$e.to)); "invalid road endpoint")
| require(([$r.roads[]|[.from,.to]|sort]|length) == ([$r.roads[]|[.from,.to]|sort]|unique|length); "duplicate undirected road")
| require(connected($r); "disconnected road graph")
| require(all($r.places[]; . as $p | has_id($areas;$p.container)); "unknown place container")
| require(all($r.expansion_ports[]; . as $p | has_id($r.nodes;$p.node)); "unknown expansion node")
| "Cross-document invariants passed"
