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
