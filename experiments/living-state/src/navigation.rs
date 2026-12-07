//! Deterministic shortest-path search on the pinned N04 candidate graph.
//! Routing only: no claim of actual traversal or mixed traffic safety.
#[derive(Clone,Copy,Debug)]
struct Arc{id:&'static str,from:usize,to:usize,length:u32,crossing:bool,exclusive:bool}
include!(env!("OCP_N04_GRAPH_RS"));
#[derive(Clone,Debug,PartialEq,Eq)]
struct Path{distance:u32,edges:Vec<&'static str>}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
enum Error{UnknownNode,UnknownEdge,Unreachable,Overflow}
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
