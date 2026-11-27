def require($ok;$message): if $ok then . else error($message) end;
$manifest[0] as $m | $catalog[0] as $c | $registry[0] as $r |
[$c.families[].branches[] | select(.id == $m.branch_id)] as $b |
null
| require(($b|length)==1; "unknown manifest branch")
| require($b[0].status == $m.stage; "manifest/catalog stage mismatch")
| require(all($m.selected_types[]; . as $id | any($b[0].types[]; .id == $id)); "selected type outside branch")
| require(any($r.milestones[]; .id == $m.target_milestone); "unknown milestone")
| require(($m.blockers|map(.id)|length)==($m.blockers|map(.id)|unique|length); "duplicate blocker")
| require(all($m.blockers[]; .status!="resolved" or ((.resolution // "")|length)>0); "missing blocker resolution")
| require(all($m.sections[]; .status!="verified" or (.evidence|length)>0); "verified section missing evidence")
| require(all($m.sections[]; .status!="not-applicable" or (.note|length)>0); "missing exclusion rationale")
| require(if (["spec-ready","prototype","validated","accepted"]|index($m.stage))!=null
  then (all($m.sections[]; .status=="verified" or .status=="not-applicable")
    and all($m.blockers[]; .status=="resolved")
    and $m.review.status=="passed" and ($m.review.evidence|length)>0
    and all(["scope","ontology","parameters","generator","acceptance"][]; . as $key | $m.sections[$key].status=="verified"))
  else true end; "premature readiness")
| "Family manifest invariants passed"
