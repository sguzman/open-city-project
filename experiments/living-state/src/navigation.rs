//! Deterministic shortest-path search on the pinned N04 candidate graph.
//! Routing only: no claim of actual traversal or mixed traffic safety.
#[derive(Clone,Copy,Debug)]
struct Arc{id:&'static str,from:usize,to:usize,length:u32,crossing:bool,exclusive:bool}
include!(env!("OCP_N04_GRAPH_RS"));
#[derive(Clone,Debug,PartialEq,Eq)]
struct Path{distance:u32,edges:Vec<&'static str>}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
enum Error{UnknownNode,UnknownEdge,Unreachable,Overflow,UnsafeStart}
fn find(start:&str,goal:&str,closed:&[&str])->Result<Path,Error>{
 let a=NODES.iter().position(|n|*n==start).ok_or(Error::UnknownNode)?;
 let b=NODES.iter().position(|n|*n==goal).ok_or(Error::UnknownNode)?;
 if closed.iter().any(|id|!ARCS.iter().any(|e|e.id==*id)){return Err(Error::UnknownEdge);}
 let n=NODES.len();
 let mut best:Vec<Option<Path>>=vec![None;n];
 let mut settled=vec![false;n];
 best[a]=Some(Path{distance:0,edges:Vec::new()});
 for _ in 0..n{
  let next=(0..n).filter(|i|!settled[*i]&&best[*i].is_some()).min_by(|i,j|{
   let p=best[*i].as_ref().unwrap();let q=best[*j].as_ref().unwrap();
   (p.distance,&p.edges,NODES[*i]).cmp(&(q.distance,&q.edges,NODES[*j]))
  });
  let Some(i)=next else{break};
  if i==b{return Ok(best[i].take().unwrap());}
  settled[i]=true;
  let current=best[i].clone().unwrap();
  for e in ARCS.iter().filter(|e|e.from==i&&!settled[e.to]&&!closed.contains(&e.id)){
   let mut candidate=current.clone();
   candidate.distance=candidate.distance.checked_add(e.length).ok_or(Error::Overflow)?;
   candidate.edges.push(e.id);
   if best[e.to].as_ref().is_none_or(|old|(candidate.distance,&candidate.edges)<(old.distance,&old.edges)){best[e.to]=Some(candidate);}
  }
 }
 Err(Error::Unreachable)
}
fn nearest<'a>(start:&str,goals:&[&'a str],closed:&[&str])->Result<(&'a str,Path),Error>{
 let mut chosen:Option<(&str,Path)>=None;
 for goal in goals{
  match find(start,goal,closed){
   Ok(p)=>{if chosen.as_ref().is_none_or(|(g,old)|(p.distance,*goal)<(old.distance,*g)){chosen=Some((goal,p));}},
   Err(Error::Unreachable)=>{},
   Err(e)=>return Err(e)
  }
 }
 chosen.ok_or(Error::Unreachable)
}
const WEST:&str="walk-west/N";
const EAST:&str="RD02/east/N";
const LOCAL:&str="RD02/west/N";
const CLOSED:[&str;2]=["N04/west>N04/east","N04/east>N04/west"];
pub fn fixture()->String{
 assert_eq!(ARCS.iter().filter(|a|a.crossing).count(),2);
 let direct=find(WEST,EAST,&[]).unwrap();
 let fallback=nearest(WEST,&[EAST,LOCAL],&CLOSED).unwrap();
 assert_eq!(direct.distance,88600);assert_eq!(direct.edges.len(),4);
 assert_eq!(find(WEST,EAST,&CLOSED),Err(Error::Unreachable));
 assert_eq!(fallback.0,LOCAL);assert_eq!(fallback.1.distance,72000);
 let mut out=format!("OCP_NAVIGATION_V0 graph={GRAPH_SHA} nodes={} arcs={} open_mm={} open_edges={} closed=unreachable fallback={} fallback_mm={}\n",NODES.len(),ARCS.len(),direct.distance,direct.edges.join(","),fallback.0,fallback.1.distance);
 for seed in [1,2,3]{out.push_str(&traversal(seed));}
 out
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn route_and_closed_crossing(){fixture();}
 #[test]fn identity_and_zero(){assert_eq!(find(WEST,WEST,&[]),Ok(Path{distance:0,edges:vec![]}));assert_eq!(find("E01",EAST,&[]),Err(Error::UnknownNode));assert_eq!(find(WEST,EAST,&["bad"]),Err(Error::UnknownEdge));}
 #[test]fn reverse_and_order(){let a=find(WEST,EAST,&[]).unwrap();let b=find(EAST,WEST,&[]).unwrap();assert_eq!(a.distance,b.distance);assert_eq!(nearest(WEST,&[EAST,LOCAL],&[]),nearest(WEST,&[LOCAL,EAST],&[]));}
 #[test]fn every_pair(){for a in NODES{for b in NODES{let p=find(a,b,&[]).unwrap();assert_eq!(p.distance,find(b,a,&[]).unwrap().distance);let mut at=*a;let mut length=0;for id in p.edges{let e=ARCS.iter().find(|e|e.id==id).unwrap();assert_eq!(NODES[e.from],at);at=NODES[e.to];length+=e.length;}assert_eq!(at,*b);assert_eq!(length,p.distance);}}}
 #[test]fn tied_goals(){let a=nearest("N04/west",&["walk-west/S","RD02/west/N"],&[]).unwrap();assert_eq!(a.0,"RD02/west/N");assert_eq!(a.1.distance,16000);}
}

// Single-agent traversal with conservative exclusive junction reservation.
// The reservation spans the connected junction segments; acquire before
// entering the first such segment, release only at a safe endpoint whose
// full 250mm footprint is outside the reservation.
#[derive(Clone,Debug,PartialEq,Eq)]
struct Walker{at:usize,route:Vec<&'static str>,index:usize,progress:u32,remainder:u32,owns:bool,distance:u32}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
enum WalkEvent{Move,Hold,Arrived}
fn outside_junction(n:usize)->bool{
 let (_,y)=COORDS[n];y+250<138000||y-250>162000
}
impl Walker{
 fn new(start:&str,goal:&str,closed:&[&str])->Result<Self,Error>{
  let p=find(start,goal,closed)?;
  let at=NODES.iter().position(|n|*n==start).ok_or(Error::UnknownNode)?;
  if !outside_junction(at){return Err(Error::UnsafeStart);}
  Ok(Self{at,route:p.edges,index:0,progress:0,remainder:0,owns:false,distance:0})
 }
 fn position(&self)->(i64,i64){
  if self.index==self.route.len(){return COORDS[self.at];}
  let e=ARCS.iter().find(|e|e.id==self.route[self.index]).unwrap();
  let (x,y)=COORDS[e.from];let (u,v)=COORDS[e.to];
  (x+(u-x).signum()*i64::from(self.progress),y+(v-y).signum()*i64::from(self.progress))
 }
 fn step(&mut self,speed:u32,closed:&[&str],external_owner:bool)->Result<WalkEvent,&'static str>{
  if speed>1500{return Err("walking speed range")}
  if closed.iter().any(|id|!ARCS.iter().any(|e|e.id==*id)){return Err("unknown closure")}
  if self.owns&&external_owner{return Err("conflicting reservation")}
  if self.index==self.route.len(){return Ok(WalkEvent::Arrived)}
  let e=ARCS.iter().find(|e|e.id==self.route[self.index]).ok_or("missing arc")?;
  if e.from!=self.at{return Err("route discontinuity")}
  if closed.contains(&e.id)||(e.exclusive&&!self.owns&&external_owner){return Ok(WalkEvent::Hold)}
  if speed==0{return Ok(WalkEvent::Hold)}
  let mut next=self.clone();
  if e.exclusive{next.owns=true;}
  let total=speed+next.remainder;
  let movement=(total/20).min(e.length-next.progress);
  next.progress+=movement;next.distance=next.distance.checked_add(movement).ok_or("distance overflow")?;
  next.remainder=total%20;
  if next.progress==e.length{
   next.at=e.to;next.index+=1;next.progress=0;
   // Discard unused step budget at corners (conservative, <= one tick/edge).
   next.remainder=0;
   if outside_junction(next.at){next.owns=false;}
  }
  let event=if next.index==next.route.len(){WalkEvent::Arrived}else{WalkEvent::Move};
  *self=next;Ok(event)
 }
}
fn traversal(seed:u64)->String{
 let speed=1000+super::draw(seed,"routine/v1","R01/ped/000001","n04-speed",0,501).unwrap() as u32;
 let mut w=Walker::new(WEST,EAST,&[]).unwrap();
 let mut held=0;let mut acquired=0;let mut released=0;let mut first_arrival=0;
 for t in 1..=2400{
  let before=w.clone();let pos=before.position();
  // External reservation initially held until tick 1000; straight RD01
  // movement still proceeds. Crossing closures are independently tested.
  let other=t<=1000;
  let event=w.step(speed,&[],other).unwrap();
  let after=w.position();
  assert!((pos.0-after.0).abs()+(pos.1-after.1).abs()<=75);
  if event==WalkEvent::Hold{assert_eq!(w,before);held+=1;}
  if !before.owns&&w.owns{acquired+=1;}
  if before.owns&&!w.owns{assert!(outside_junction(w.at));released+=1;}
  if event==WalkEvent::Arrived{first_arrival=t;break;}
 }
 assert_eq!(w.position(),(100300,166000));assert_eq!(w.distance,88600);
 assert!(!w.owns);assert_eq!((acquired,released),(1,1));assert!(held>0&&first_arrival>1000);
 let mut fallback=Walker::new(WEST,LOCAL,&CLOSED).unwrap();
 for _ in 0..2400{if fallback.step(speed,&CLOSED,false).unwrap()==WalkEvent::Arrived{break;}}
 assert_eq!(fallback.position(),(83700,166000));assert_eq!(fallback.distance,72000);assert!(!fallback.owns);
 format!("OCP_N04_TRAVERSAL seed={seed} speed_mm_s={speed} arrival_tick={first_arrival} held_ticks={held} distance_mm={} reservations={acquired}/{released} fallback_mm={}\n",w.distance,fallback.distance)
}
#[cfg(test)]
mod traversal_tests{
 use super::*;
 #[test]fn seeded_traversal(){for seed in [1,2,3]{assert_eq!(traversal(seed),traversal(seed));}}
 #[test]fn closure_and_conflict_rollback(){
  let mut w=Walker::new("walk-west/S",EAST,&[]).unwrap();
  let before=w.clone();assert_eq!(w.step(1200,&["walk-west/S>N04/west"],false),Ok(WalkEvent::Hold));assert_eq!(w,before);
  assert_eq!(w.step(1200,&[],true),Ok(WalkEvent::Hold));assert_eq!(w,before);
  assert!(w.step(1501,&[],false).is_err());assert_eq!(w,before);
  w.step(1200,&[],false).unwrap();assert!(w.owns);
  let before=w.clone();assert!(w.step(1200,&[],true).is_err());assert_eq!(w,before);
 }
 #[test]fn retains_inside_reservation(){
  let mut w=Walker::new("walk-west/S","N04/east",&[]).unwrap();
  for _ in 0..1000{if w.step(1500,&[],false).unwrap()==WalkEvent::Arrived{break;}}
  assert_eq!(w.position(),(100300,150000));assert!(w.owns);
 }
}

// Goal selection is policy; path validation, reservation and motion remain
// host responsibilities. Only replace a route at a safe unoccupied node.
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
enum GoalState{Seeking,Primary,Fallback,Unreachable,Arrived}
#[derive(Clone,Debug,PartialEq,Eq)]
struct GoalWalker{walker:Walker,state:GoalState,goal:Option<&'static str>,tick:u32,plans:u32,unreachable_events:u32,holds:u32}
impl GoalWalker{
 fn new()->Self{
  Self{walker:Walker::new(WEST,WEST,&[]).unwrap(),state:GoalState::Seeking,goal:None,tick:0,plans:0,unreachable_events:0,holds:0}
 }
 fn choose(&mut self,closed:&[&str])->Result<(),Error>{
  let w=&self.walker;
  if w.owns||w.progress!=0||!outside_junction(w.at){return Err(Error::UnsafeStart);}
  let start=NODES[w.at];
  let candidate=match find(start,EAST,closed){
   Ok(p)=>Ok((EAST,p,GoalState::Primary)),
   Err(Error::Unreachable)=>match find(start,LOCAL,closed){
    Ok(p)=>Ok((LOCAL,p,GoalState::Fallback)),
    Err(e)=>Err(e)
   },
   Err(e)=>Err(e)
  };
  if let Err(e)=&candidate{if *e!=Error::Unreachable{return Err(*e);}}
  self.plans+=1;
  match candidate{
   Ok((goal,p,state))=>{
    self.walker.route=p.edges;self.walker.index=0;
    self.walker.remainder=0;self.goal=Some(goal);self.state=state;
   }
   Err(Error::Unreachable)=>{
    if self.state!=GoalState::Unreachable{self.unreachable_events+=1;}
    self.walker.route.clear();self.walker.index=0;
    self.walker.remainder=0;self.goal=None;self.state=GoalState::Unreachable;
   }
   Err(e)=>return Err(e)
  }
  Ok(())
 }
 fn step(&mut self,speed:u32,closed:&[&str],external_owner:bool)->Result<(),&'static str>{
  if speed>1500{return Err("walking speed range")}
  if closed.iter().any(|id|!ARCS.iter().any(|e|e.id==*id)){return Err("unknown closure")}
  if self.walker.owns&&external_owner{return Err("conflicting reservation")}
  let mut next=self.clone();
  next.tick=next.tick.checked_add(1).ok_or("tick overflow")?;
  if next.tick>10000{return Err("fixture horizon")}
  if next.state==GoalState::Arrived{*self=next;return Ok(());}
  let safe=!next.walker.owns&&next.walker.progress==0&&outside_junction(next.walker.at);
  let invalid=next.walker.route[next.walker.index..].iter().any(|e|closed.contains(e));
  // Do not depart a safe node along an invalid route while waiting for
  // the next 5 Hz decision. Otherwise a future closure can strand the
  // walker inside an exclusive junction before replanning is legal.
  if safe&&(next.goal.is_none()||invalid){
   if next.tick==1||next.tick%4==0{
    next.choose(closed).map_err(|_|"goal selection")?;
   }else{
    next.holds+=1;
    *self=next;
    return Ok(());
   }
  }
  if next.goal.is_none(){next.holds+=1;}
  else{
   match next.walker.step(speed,closed,external_owner)?{
    WalkEvent::Hold=>next.holds+=1,
    WalkEvent::Arrived=>next.state=GoalState::Arrived,
    WalkEvent::Move=>{}
   }
  }
  *self=next;Ok(())
 }
}
const ALL_EXITS_CLOSED:[&str;1]=["walk-west/N>walk-west/S"];
fn goal_case(seed:u64,case:u32)->String{
 let speed=1000+super::draw(seed,"routine/v1","R01/ped/000001","n04-speed",0,501).unwrap() as u32;
 let mut g=GoalWalker::new();
 for t in 1..=2400{
  let closed:&[&str]=match case{1=>&CLOSED,2 if t>=101=>&CLOSED,3=>&ALL_EXITS_CLOSED,4 if t<=100=>&ALL_EXITS_CLOSED,_=>&[]};
  let before=g.walker.position();
  g.step(speed,closed,false).unwrap();
  let after=g.walker.position();
  assert!((before.0-after.0).abs()+(before.1-after.1).abs()<=75);
  if g.state==GoalState::Arrived{break;}
 }
 match case{
  0|4=>{assert_eq!(g.state,GoalState::Arrived);assert_eq!(g.goal,Some(EAST));assert_eq!(g.walker.distance,88600);}
  1|2=>{assert_eq!(g.state,GoalState::Arrived);assert_eq!(g.goal,Some(LOCAL));assert_eq!(g.walker.distance,72000);}
  3=>{assert_eq!(g.state,GoalState::Unreachable);assert_eq!(g.walker.distance,0);assert_eq!(g.unreachable_events,1);}
  _=>unreachable!()
 }
 assert!(!g.walker.owns);
 if case==2{assert_eq!(g.plans,2);}
 if case==4{assert_eq!(g.unreachable_events,1);}
 format!("OCP_N04_GOAL seed={seed} case={case} state={:?} goal={} ticks={} distance_mm={} plans={} unreachable_events={} held_ticks={}\n",g.state,g.goal.unwrap_or("none"),g.tick,g.walker.distance,g.plans,g.unreachable_events,g.holds)
}
pub fn goal_fixture(seed:u64)->String{
 let mut out=String::new();
 for case in 0..5{out.push_str(&goal_case(seed,case));}
 out
}
#[cfg(test)]
mod goal_tests{
 use super::*;
 #[test]fn goal_cases(){for seed in [1,2,3]{assert_eq!(goal_fixture(seed),goal_fixture(seed));}}
 #[test]fn invalid_input_atomic(){
  let mut g=GoalWalker::new();
  let before=g.clone();
  assert!(g.step(1501,&[],false).is_err());assert_eq!(g,before);
  assert!(g.step(1200,&["bad"],false).is_err());assert_eq!(g,before);
 }
 #[test]fn safe_waypoint_waits_for_decision(){
  // A route's downstream crossing closes just after a non-decision
  // arrival at the last safe node before the reserved junction.
  let mut g=GoalWalker::new();
  g.walker=Walker::new("walk-west/S",EAST,&[]).unwrap();
  g.goal=Some(EAST);g.state=GoalState::Primary;g.tick=1;
  let before=g.walker.clone();
  for t in [2,3]{
   g.step(1200,&CLOSED,false).unwrap();
   assert_eq!(g.tick,t);assert_eq!(g.walker,before);
   assert!(!g.walker.owns);assert_eq!(g.plans,0);
  }
  g.step(1200,&CLOSED,false).unwrap();
  assert_eq!(g.tick,4);assert_eq!(g.goal,Some(LOCAL));
  assert_eq!(g.state,GoalState::Fallback);assert_eq!(g.plans,1);
  assert!(g.walker.owns);assert!(g.walker.distance>0);
 }
 #[test]fn malformed_closure_does_not_mutate_policy(){
  let mut g=GoalWalker::new();let before=g.clone();
  assert_eq!(g.choose(&["bad"]),Err(Error::UnknownEdge));
  assert_eq!(g,before);
 }
 #[test]fn unsafe_spawn_and_reroute(){
  assert_eq!(Walker::new("N04/west",EAST,&[]),Err(Error::UnsafeStart));
  let mut g=GoalWalker::new();g.step(1200,&[],false).unwrap();
  let before=g.clone();assert_eq!(g.choose(&CLOSED),Err(Error::UnsafeStart));assert_eq!(g,before);
 }
}

// Shared two-agent reservation experiment. Competing routes use distinct
// approach/exit stubs. One immutable pre-tick snapshot, one atomic commit.
// FIFO request age with stable actor-ID tie-break; no same-tick handoff.
#[derive(Clone,Debug,PartialEq,Eq)]
struct Participant{id:&'static str,walker:Walker,speed:u32,requested:Option<u32>,wait:u32,arrival:Option<u32>}
#[derive(Clone,Debug,PartialEq,Eq)]
struct Shared{actors:Vec<Participant>,owner:Option<&'static str>,tick:u32,grants:Vec<&'static str>,releases:u32,exit_denials:u32}
fn swept_clear(a:(i64,i64),b:(i64,i64),c:(i64,i64),d:(i64,i64))->bool{
 // Conservative AABB of each cardinal step expanded by 250mm.
 a.0.max(b.0)+500<c.0.min(d.0)||c.0.max(d.0)+500<a.0.min(b.0)||
 a.1.max(b.1)+500<c.1.min(d.1)||c.1.max(d.1)+500<a.1.min(b.1)
}
// An eligible reservation request must have a clear planned exit from
// the junction to a safe endpoint. Use the immutable pre-tick snapshot,
// not the optimistic positions after other agents move.
fn planned_exit(w:&Walker)->Option<&'static Arc>{
 w.route[w.index..].iter().filter_map(|id|ARCS.iter().find(|e|e.id==*id)).find(|e|e.exclusive&&outside_junction(e.to))
}
fn clear_exit(actor:&Participant,others:&[Participant])->bool{
 let Some(e)=planned_exit(&actor.walker)else{return false};
 let (a,b)=(COORDS[e.from],COORDS[e.to]);
 others.iter().filter(|other|other.id!=actor.id).all(|other|{
  let p=other.walker.position();swept_clear(a,b,p,p)
 })
}
impl Shared{
 fn new(mut actors:Vec<Participant>)->Result<Self,&'static str>{
  actors.sort_by_key(|a|a.id);
  if actors.len()!=2||actors[0].id==actors[1].id{return Err("two unique actor IDs required")}
  if actors.iter().any(|a|a.speed>1500||a.walker.owns||!outside_junction(a.walker.at)){return Err("invalid participant")}
  if actors.iter().any(|a|a.walker.route.iter().any(|id|ARCS.iter().any(|e|e.id==*id&&e.exclusive))&&planned_exit(&a.walker).is_none()){return Err("junction route has no safe exit")}
  let a=actors[0].walker.position();let b=actors[1].walker.position();
  if !swept_clear(a,a,b,b){return Err("overlapping spawn")}
  Ok(Self{actors,owner:None,tick:0,grants:vec![],releases:0,exit_denials:0})
 }
 fn step(&mut self,paused:Option<&str>)->Result<(),&'static str>{
  if self.actors.iter().filter(|a|a.walker.owns).count()!=usize::from(self.owner.is_some())||
   self.actors.iter().any(|a|a.walker.owns!=(self.owner==Some(a.id))){return Err("reservation invariant")}
  if paused.is_some_and(|id|!self.actors.iter().any(|a|a.id==id)){return Err("unknown pause actor")}
  let mut next=self.clone();
  next.tick=next.tick.checked_add(1).ok_or("tick overflow")?;
  if next.tick>10000{return Err("fixture horizon")}
  for a in &mut next.actors{
   let approaching=a.walker.route.get(a.walker.index).is_some_and(|id|ARCS.iter().any(|e|e.id==*id&&e.exclusive));
   if approaching&&!a.walker.owns&&a.arrival.is_none(){a.requested.get_or_insert(next.tick);}
   else{a.requested=None;}
  }
  let allowed=if self.owner.is_some(){self.owner}else{
   let mut eligible=vec![];
   for a in &next.actors{
    if a.requested.is_none()||a.speed==0||paused==Some(a.id){continue;}
    if clear_exit(a,&self.actors){eligible.push((a.requested.unwrap(),a.id));}
    else{next.exit_denials+=1;}
   }
   eligible.into_iter().min().map(|(_,id)|id)
  };
  for a in &mut next.actors{
   if a.arrival.is_some(){continue;}
   let external=allowed!=Some(a.id);
   // No grant means no new entry; nonexclusive movement remains legal.
   let speed=if paused==Some(a.id){0}else{a.speed};
   let event=a.walker.step(speed,&[],external)?;
   if event==WalkEvent::Hold{a.wait+=1;}
   if event==WalkEvent::Arrived{a.arrival=Some(next.tick);}
   if a.walker.owns{a.requested=None;}
  }
  let owners:Vec<_>=next.actors.iter().filter(|a|a.walker.owns).map(|a|a.id).collect();
  if owners.len()>1{return Err("multiple owners")}
  next.owner=owners.first().copied();
  if self.owner!=next.owner{
   if self.owner.is_some(){next.releases+=1;}
   if let Some(id)=next.owner{next.grants.push(id);}
  }
  if !swept_clear(self.actors[0].walker.position(),next.actors[0].walker.position(),self.actors[1].walker.position(),next.actors[1].walker.position()){return Err("swept occupancy conflict")}
  *self=next;Ok(())
 }
}
fn shared_start(seed:u64,reverse:bool,tie:bool)->Shared{
 let mut actors=vec![];
 for (id,start,goal) in [("R01/ped/000001",WEST,EAST),("R01/ped/000002","walk-east/N",LOCAL)]{
  let speed=if tie{1200}else{1000+super::draw(seed,"routine/v1",id,"shared-speed",0,501).unwrap() as u32};
  actors.push(Participant{id,walker:Walker::new(start,goal,&[]).unwrap(),speed,requested:None,wait:0,arrival:None});
 }
 if reverse{actors.reverse();}
 Shared::new(actors).unwrap()
}
fn shared_case(seed:u64,case:u32)->String{
 let mut w=shared_start(seed,false,case==1);let mut replay=shared_start(seed,true,case==1);
 let mut pause_left=if case==2{80}else{0};
 for _ in 0..4000{
  let pause=if pause_left>0{w.owner}else{None};
  if pause.is_some(){pause_left-=1;}
  w.step(pause).unwrap();replay.step(pause).unwrap();assert_eq!(w,replay);
  if w.actors.iter().all(|a|a.arrival.is_some()){break;}
 }
 assert!(w.actors.iter().all(|a|a.arrival.is_some()&&a.walker.distance==88600));
 assert_eq!(w.grants.len(),2);assert_eq!(w.releases,2);assert_eq!(w.owner,None);
 if case==1{assert_eq!(w.grants[0],"R01/ped/000001");}
 assert!(w.actors.iter().any(|a|a.wait>0));
 format!("OCP_N04_SHARED seed={seed} case={case} ticks={} first={} arrivals={}/{} waits={}/{} grants={} releases={} conflicts=0\n",w.tick,w.grants[0],w.actors[0].arrival.unwrap(),w.actors[1].arrival.unwrap(),w.actors[0].wait,w.actors[1].wait,w.grants.len(),w.releases)
}
pub fn shared_fixture(seed:u64)->String{
 let mut out=String::new();for case in 0..3{out.push_str(&shared_case(seed,case));}out.push_str(&exit_fixture(seed));out
}
#[cfg(test)]
mod shared_tests{
 use super::*;
 #[test]fn contention_and_replay(){for seed in [1,2,3]{shared_fixture(seed);}}
 #[test]fn invalid_snapshot_atomic(){
  let mut w=shared_start(1,false,true);
  let before=w.clone();assert!(w.step(Some("unknown")).is_err());assert_eq!(w,before);
  w.owner=Some("R01/ped/000001");let before=w.clone();
  assert!(w.step(None).is_err());assert_eq!(w,before);
 }
 #[test]fn overlapping_spawn_and_sweeps(){
  let w=shared_start(1,false,true);let mut actors=w.actors.clone();
  actors[1].walker=actors[0].walker.clone();
  assert_eq!(Shared::new(actors),Err("overlapping spawn"));
  assert!(!swept_clear((0,0),(75,0),(550,0),(550,0)));
  assert!(swept_clear((0,0),(75,0),(576,0),(576,0)));
 }
}

fn exit_start(seed:u64,reverse:bool)->Shared{
 let mut actors=vec![];
 // A needs the east-south exit currently occupied by B. B can leave
 // northbound on the east sidewalk without meeting A on the west approach.
 for (id,start,goal) in [("R01/ped/000001","walk-west/S",EAST),("R01/ped/000002",EAST,"walk-east/N")]{
  let speed=1000+super::draw(seed,"routine/v1",id,"exit-speed",0,501).unwrap() as u32;
  actors.push(Participant{id,walker:Walker::new(start,goal,&[]).unwrap(),speed,requested:None,wait:0,arrival:None});
 }
 if reverse{actors.reverse();}
 Shared::new(actors).unwrap()
}
fn exit_case(seed:u64,permanent:bool)->String{
 let mut w=exit_start(seed,false);let mut replay=exit_start(seed,true);
 let before=w.actors[0].walker.clone();
 let limit=if permanent{400}else{4000};
 for t in 1..=limit{
  let pause=if permanent||t<=80{Some("R01/ped/000002")}else{None};
  w.step(pause).unwrap();replay.step(pause).unwrap();assert_eq!(w,replay);
  if t<=80||permanent{
   assert_eq!(w.owner,None);assert_eq!(w.actors[0].walker,before);
   assert!(w.grants.is_empty());assert_eq!(w.exit_denials,t);
  }
  if w.actors.iter().all(|a|a.arrival.is_some()){break;}
 }
 if permanent{
  assert_eq!(w.exit_denials,400);assert_eq!(w.actors[0].wait,400);
  assert!(w.actors.iter().all(|a|a.arrival.is_none()));assert!(w.grants.is_empty());
 }else{
  assert_eq!(w.grants,vec!["R01/ped/000002","R01/ped/000001"]);
  assert_eq!(w.releases,2);assert_eq!(w.owner,None);
  assert!(w.actors.iter().all(|a|a.arrival.is_some()));
  assert_eq!(w.actors[0].walker.distance,48600);
  assert_eq!(w.actors[1].walker.distance,72000);
 }
 format!("OCP_N04_EXIT seed={seed} permanent={} ticks={} denied={} grants={} releases={} arrivals={}/{}\n",u8::from(permanent),w.tick,w.exit_denials,w.grants.len(),w.releases,w.actors[0].arrival.unwrap_or(0),w.actors[1].arrival.unwrap_or(0))
}
pub fn exit_fixture(seed:u64)->String{
 format!("{}{}",exit_case(seed,false),exit_case(seed,true))
}
#[cfg(test)]
mod exit_tests{
 use super::*;
 #[test]fn occupied_exit_cases(){for seed in [1,2,3]{assert_eq!(exit_fixture(seed),exit_fixture(seed));}}
 #[test]fn shared_route_must_exit(){
  let mut actors=exit_start(1,false).actors;
  actors[0].walker=Walker::new("walk-west/S","N04/west",&[]).unwrap();
  assert_eq!(Shared::new(actors),Err("junction route has no safe exit"));
 }
}

// Mixed-mode experiment: the existing walker and kinematic car share one
// exclusive N04 owner. Requests originate in the same pre-tick snapshot.
// A stationary exit proxy is injected in case 3, not a third live vehicle.
use super::vehicle::{Car,Event as CarEvent,SOUTH,NORTH};
#[derive(Clone,Copy,Debug,PartialEq,Eq,PartialOrd,Ord)]
enum Mode{Pedestrian,Vehicle}
#[derive(Clone,Debug,PartialEq,Eq)]
struct Mixed{
 ped:Walker,car:Car,ped_speed:u32,tick:u32,owner:Option<Mode>,
 ped_request:Option<u32>,car_request:Option<u32>,
 ped_arrival:Option<u32>,car_arrival:Option<u32>,
 ped_wait:u32,car_wait:u32,denials:u32,grants:Vec<Mode>,releases:u32
}
fn mixed_clear(p:(i64,i64),q:(i64,i64),a:(i64,i64),b:(i64,i64))->bool{
 // Walker radius 250mm + conservative car half-width/length 910/2470.
 p.0.max(q.0)+1160<a.0.min(b.0)||a.0.max(b.0)+1160<p.0.min(q.0)||
 p.1.max(q.1)+2720<a.1.min(b.1)||a.1.max(b.1)+2720<p.1.min(q.1)
}
impl Mixed{
 fn new(seed:u64,case:u32)->Self{
  let cap=250+super::draw(seed,"traffic/v1","R01/veh/000001","mixed-cap",0,151).unwrap() as u32;
  let speed=1000+super::draw(seed,"routine/v1","R01/ped/000001","mixed-speed",0,501).unwrap() as u32;
  let (start,lanes)=match case{
   0=>("walk-west/S",&SOUTH[..]),
   1=>(WEST,&NORTH[..]),
   2=>("walk-west/S",&SOUTH[1..]),
   3=>(WEST,&SOUTH[1..]),
   _=>unreachable!()
  };
  Self{ped:Walker::new(start,EAST,&[]).unwrap(),car:Car::new(lanes,cap).unwrap(),ped_speed:speed,tick:0,owner:None,ped_request:None,car_request:None,ped_arrival:None,car_arrival:None,ped_wait:0,car_wait:0,denials:0,grants:vec![],releases:0}
 }
 fn step(&mut self,exit_blocked:bool)->Result<(),&'static str>{
  if self.ped.owns!=(self.owner==Some(Mode::Pedestrian))||self.car.owns()!=(self.owner==Some(Mode::Vehicle)){return Err("mixed reservation invariant")}
  let mut next=self.clone();
  next.tick=next.tick.checked_add(1).ok_or("tick overflow")?;
  if next.tick>10000{return Err("fixture horizon")}
  let ped_ready=self.ped_arrival.is_none()&&!self.ped.owns&&self.ped.route.get(self.ped.index).is_some_and(|id|ARCS.iter().any(|e|e.id==*id&&e.exclusive));
  let car_ready=self.car_arrival.is_none()&&self.car.requests();
  if ped_ready{next.ped_request.get_or_insert(next.tick);}else{next.ped_request=None;}
  if car_ready{next.car_request.get_or_insert(next.tick);}else{next.car_request=None;}
  let grant=if let Some(o)=self.owner{Some(o)}else{
   let mut candidates=vec![];
   if let Some(t)=next.ped_request{candidates.push((t,Mode::Pedestrian));}
   if let Some(t)=next.car_request{
    if exit_blocked{next.denials+=1;}else{candidates.push((t,Mode::Vehicle));}
   }
   // Mode ordering is the documented tie-break for the two fixed IDs:
   // R01/ped/000001 precedes R01/veh/000001.
   candidates.into_iter().min().map(|(_,m)|m)
  };
  if self.ped_arrival.is_none(){
   match next.ped.step(next.ped_speed,&[],grant!=Some(Mode::Pedestrian))?{
    WalkEvent::Hold=>next.ped_wait+=1,
    WalkEvent::Arrived=>next.ped_arrival=Some(next.tick),
    WalkEvent::Move=>{}
   }
  }
  if self.car_arrival.is_none(){
   match next.car.step(grant!=Some(Mode::Vehicle))?{
    CarEvent::Hold=>next.car_wait+=1,
    CarEvent::Arrived=>next.car_arrival=Some(next.tick),
    CarEvent::Move=>{}
   }
  }
  next.owner=match(next.ped.owns,next.car.owns()){
   (true,true)=>return Err("simultaneous mixed ownership"),
   (true,false)=>Some(Mode::Pedestrian),(false,true)=>Some(Mode::Vehicle),_=>None
  };
  if next.owner!=self.owner{
   if self.owner.is_some(){next.releases+=1;}
   if let Some(m)=next.owner{next.grants.push(m);}
  }
  let p=next.ped.position();let c=next.car.position();
  if !mixed_clear(self.ped.position(),p,self.car.position(),c){return Err("mixed swept overlap")}
  if !next.ped.owns&&!(p.1+250<138000||p.1-250>162000){return Err("unreserved pedestrian footprint")}
  if !next.car.owns()&&!(c.1+2470<138000||c.1-2470>162000){return Err("unreserved car footprint")}
  // The case-3 proxy occupies the southbound endpoint while active.
  if exit_blocked&&c.0==90250&&c.1+4940>=166000{return Err("occupied vehicle exit overlap")}
  *self=next;Ok(())
 }
}
fn mixed_case(seed:u64,case:u32)->String{
 use std::fmt::Write;
 let mut m=Mixed::new(seed,case);
 let mut out=format!("OCP_MIXED_TRACE seed={seed} case={case}\n");
 for t in 1..=4000{
  let blocked=case==3&&t<=80;
  m.step(blocked).unwrap();
  let p=m.ped.position();let c=m.car.position();
  if blocked{assert_eq!(m.owner,None);assert_eq!(m.car.distance(),0);assert_eq!(m.denials,t);}
  writeln!(out,"{t},{},{},{},{},{},{:?}",p.0,p.1,c.0,c.1,m.car.speed(),m.owner).unwrap();
  if m.ped_arrival.is_some()&&m.car_arrival.is_some(){break;}
 }
 assert!(m.ped_arrival.is_some()&&m.car_arrival.is_some());
 assert_eq!(m.grants.len(),2);assert_eq!(m.releases,2);assert_eq!(m.owner,None);
 assert_eq!(m.ped.distance,if case==0||case==2{48600}else{88600});
 assert_eq!(m.car.distance(),if case>=2{32000}else{72000});
 assert_eq!(m.grants[0],if case==0||case==2{Mode::Pedestrian}else{Mode::Vehicle});
 if case==3{assert_eq!(m.denials,80);}
 writeln!(out,"OCP_N04_MIXED seed={seed} case={case} ticks={} first={:?} arrivals={}/{} waits={}/{} exit_denials={} grants={} releases={} conflicts=0",m.tick,m.grants[0],m.ped_arrival.unwrap(),m.car_arrival.unwrap(),m.ped_wait,m.car_wait,m.denials,m.grants.len(),m.releases).unwrap();
 out
}
pub fn mixed_fixture(seed:u64)->String{
 let mut out=String::new();for case in 0..4{out.push_str(&mixed_case(seed,case));}out
}
#[cfg(test)]
mod mixed_tests{
 use super::*;
 #[test]fn mixed_cases(){for seed in [1,2,3]{assert_eq!(mixed_fixture(seed),mixed_fixture(seed));}}
 #[test]fn mixed_sweep_boundaries(){
  assert!(!mixed_clear((0,0),(75,0),(1200,0),(1200,0)));
  assert!(mixed_clear((0,0),(75,0),(1236,0),(1236,0)));
 }
 #[test]fn owner_mismatch_atomic(){
  let mut m=Mixed::new(1,0);m.owner=Some(Mode::Vehicle);
  let before=m.clone();assert!(m.step(false).is_err());assert_eq!(m,before);
 }
}

// Renderer-facing bounded live scene. The renderer cannot mutate route or
// reservation state; the verified Mixed host remains authoritative.
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
pub(crate) struct ActorPose{
 pub(crate) id:&'static str,pub(crate) x_mm:i64,pub(crate) y_mm:i64,
 pub(crate) heading_deg:i32,pub(crate) arrived:bool
}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
pub(crate) struct SceneFrame{
 pub(crate) tick:u32,pub(crate) actors:[ActorPose;2],
 pub(crate) owner:Option<&'static str>,pub(crate) complete:bool
}
#[derive(Clone,Debug,PartialEq,Eq)]
pub(crate) struct LiveScene{state:Mixed,headings:[i32;2]}
const LIVE_IDS:[&str;2]=["R01/ped/000001","R01/veh/000001"];
fn heading(a:(i64,i64),b:(i64,i64),previous:i32)->i32{
 match ((b.0-a.0).signum(),(b.1-a.1).signum()){
  (0,1)=>0,(1,0)=>90,(0,-1)=>180,(-1,0)=>270,_=>previous
 }
}
impl LiveScene{
 pub(crate) fn new(seed:u64)->Self{Self{state:Mixed::new(seed,0),headings:[0,0]}}
 pub(crate) fn frame(&self)->SceneFrame{
  let m=&self.state;let p=m.ped.position();let c=m.car.position();
  SceneFrame{tick:m.tick,actors:[
   ActorPose{id:LIVE_IDS[0],x_mm:p.0,y_mm:p.1,heading_deg:self.headings[0],arrived:m.ped_arrival.is_some()},
   ActorPose{id:LIVE_IDS[1],x_mm:c.0,y_mm:c.1,heading_deg:self.headings[1],arrived:m.car_arrival.is_some()}
  ],owner:m.owner.map(|v|if v==Mode::Pedestrian{LIVE_IDS[0]}else{LIVE_IDS[1]}),complete:m.ped_arrival.is_some()&&m.car_arrival.is_some()}
 }
 pub(crate) fn step(&mut self)->Result<SceneFrame,&'static str>{
  if self.frame().complete{return Ok(self.frame());}
  let before=[self.state.ped.position(),self.state.car.position()];
  self.state.step(false)?;
  let after=[self.state.ped.position(),self.state.car.position()];
  for i in 0..2{self.headings[i]=heading(before[i],after[i],self.headings[i]);}
  Ok(self.frame())
 }
}
// Exact coordinate conversion lives at the presentation boundary. The
// authoritative frame uses map millimetres; runtime z is map y - 66m.
pub(crate) fn runtime_xz_mm(p:ActorPose)->(i64,i64){(p.x_mm,p.y_mm-66000)}
pub fn live_fixture(seed:u64)->String{
 use std::fmt::Write;
 let mut scene=LiveScene::new(seed);
 let mut independent=Mixed::new(seed,0);
 let mut out=format!("OCP_LIVE_SCENE_V0 seed={seed} actors=2 hz=20\n");
 for t in 0..=4000{
  let f=if t==0{scene.frame()}else{independent.step(false).unwrap();scene.step().unwrap()};
  assert_eq!(f.tick,t);assert_eq!(scene.state,independent);
  for a in f.actors{
   let (x,z)=runtime_xz_mm(a);
   writeln!(out,"{t},{},{x},{z},{},{}",a.id,a.heading_deg,u8::from(a.arrived)).unwrap();
  }
  if f.complete{
   assert_eq!(f.owner,None);
   assert_eq!(scene.step().unwrap(),f);
   assert_eq!(f.actors[0].x_mm,100300);
   assert_eq!(f.actors[1].x_mm,90250);
   writeln!(out,"OCP_LIVE_DONE seed={seed} ticks={t} actors=2 arrivals=2 owner=none").unwrap();
   return out;
  }
 }
 panic!("live fixture did not complete")
}
#[cfg(test)]
mod live_tests{
 use super::*;
 #[test]fn live_host_and_reset(){for seed in [1,2,3]{assert_eq!(live_fixture(seed),live_fixture(seed));}}
 #[test]fn initial_pose_mapping(){
  let s=LiveScene::new(1);let f=s.frame();
  assert_eq!(f.tick,0);assert_eq!(f.owner,None);
  assert_eq!(runtime_xz_mm(f.actors[0]),(83700,68000));
  assert_eq!(runtime_xz_mm(f.actors[1]),(90250,28000));
 }
 #[test]fn cardinal_heading(){
  for (p,h) in [((0,1),0),((1,0),90),((0,-1),180),((-1,0),270)]{assert_eq!(heading((0,0),p,99),h);}
  assert_eq!(heading((0,0),(0,0),90),90);
 }
}
