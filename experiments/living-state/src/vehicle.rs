//! Bounded straight-line kinematic traffic fixture. Discrete 20 Hz speed
//! in mm/tick; 5 mm/tick acceleration and 10 mm/tick braking per step.
//! Stops at each verified graph endpoint. No steering or emergency dynamics.
use std::fmt::Write;
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
struct Lane{id:&'static str,from:&'static str,to:&'static str,x:i64,y0:i64,y1:i64,length:u32,exclusive:bool}
include!(env!("OCP_N04_VEHICLE_RS"));
const ACCEL:u32=5;
const BRAKE:u32=10;
const HALF_LENGTH:i64=2470;
fn stop_budget(mut v:u32)->u32{
 let mut d=0;
 while v>0{d+=v;v=v.saturating_sub(BRAKE);}
 d
}
#[derive(Clone,Debug,PartialEq,Eq)]
pub(crate) struct Car{route:Vec<usize>,index:usize,progress:u32,speed:u32,cap:u32,owns:bool,distance:u32,grants:u32,releases:u32}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
pub(crate) enum Event{Move,Hold,Arrived}
impl Car{
 pub(crate) fn new(ids:&[&str],cap:u32)->Result<Self,&'static str>{
  if ids.is_empty()||ids.len()>4||!(250..=400).contains(&cap){return Err("invalid route or cap")}
  let route:Vec<_>=ids.iter().map(|id|LANES.iter().position(|e|e.id==*id).ok_or("unknown directed lane")).collect::<Result<_,_>>()?;
  if route.windows(2).any(|p|LANES[p[0]].to!=LANES[p[1]].from){return Err("discontinuous route")}
  Ok(Self{route,index:0,progress:0,speed:0,cap,owns:false,distance:0,grants:0,releases:0})
 }
 fn lane(&self)->&Lane{&LANES[self.route[self.index.min(self.route.len()-1)]]}
 pub(crate) fn position(&self)->(i64,i64){
  let e=self.lane();
  let p=if self.index==self.route.len(){e.length}else{self.progress};
  (e.x,e.y0+(e.y1-e.y0).signum()*i64::from(p))
 }
 pub(crate) fn owns(&self)->bool{self.owns}
 pub(crate) fn requests(&self)->bool{self.index<self.route.len()&&self.lane().exclusive&&!self.owns}
 pub(crate) fn distance(&self)->u32{self.distance}
 pub(crate) fn speed(&self)->u32{self.speed}
 pub(crate) fn step(&mut self,external_owner:bool)->Result<Event,&'static str>{
  if self.owns&&external_owner{return Err("conflicting reservation")}
  if self.index==self.route.len(){return Ok(Event::Arrived)}
  let e=*self.lane();
  if e.exclusive&&!self.owns&&external_owner{
   if self.speed!=0||self.progress!=0{return Err("unsafe entry state")}
   return Ok(Event::Hold)
  }
  let mut next=self.clone();
  if e.exclusive&&!next.owns{
   if next.speed!=0||next.progress!=0{return Err("unsafe acquisition")}
   next.owns=true;next.grants+=1;
  }
  let remaining=e.length-next.progress;
  // Choose the fastest feasible next tick velocity with a guaranteed
  // discrete stopping envelope, not a late position clamp.
  let high=(next.speed+ACCEL).min(next.cap);
  let low=next.speed.saturating_sub(BRAKE);
  let v=(low..=high).rev().find(|&v|stop_budget(v)<=remaining).ok_or("stopping envelope infeasible")?;
  next.speed=v;next.progress+=v;next.distance+=v;
  if next.progress==e.length&&v==0{
   let (_,y)=next.position();
   if next.owns{
    if !(y+HALF_LENGTH<138000||y-HALF_LENGTH>162000){return Err("unsafe release")}
    next.owns=false;next.releases+=1;
   }
   next.index+=1;next.progress=0;
  }
  let event=if next.index==next.route.len(){Event::Arrived}else{Event::Move};
  *self=next;Ok(event)
 }
}

// Manual driver uses the same discrete acceleration, braking and stopping
// envelope as autonomous traffic. Neutral and negative throttle brake.
pub(crate) fn manual_speed(speed:u32,cap:u32,remaining:u32,throttle:i16)->Result<u32,&'static str>{
 if cap==0||cap>400||speed>cap||!(-1000..=1000).contains(&throttle){return Err("invalid manual speed input")}
 let target=cap*u32::from(throttle.max(0) as u16)/1000;
 let low=speed.saturating_sub(BRAKE);
 let high=(speed+ACCEL).min(target).max(low);
 (low..=high).rev().find(|&v|stop_budget(v)<=remaining).ok_or("manual stopping envelope infeasible")
}

pub(crate) const SOUTH:[&str;2]=["lane-south/N>lane-south/S","lane-south/S>RD02/lane-south/N"];
pub(crate) const NORTH:[&str;2]=["RD02/lane-north/N>lane-north/S","lane-north/S>lane-north/N"];
fn run(seed:u64,north:bool)->String{
 let id=if north{"R01/veh/000002"}else{"R01/veh/000001"};
 let cap=250+super::draw(seed,"traffic/v1",id,"through-cap",0,151).unwrap() as u32;
 let mut c=Car::new(if north{&NORTH}else{&SOUTH},cap).unwrap();
 let mut held=0;let mut max_speed=0;let mut arrival=0;
 let mut out=format!("OCP_VEHICLE_TRACE seed={seed} north={} graph={GRAPH_SHA} cap_mm_tick={cap}\n",u8::from(north));
 for tick in 1..=1000{
  let before=c.clone();let p=before.position();
  let external=tick<=300;
  let event=c.step(external).unwrap();
  let q=c.position();
  assert_eq!(p.0,q.0);
  assert!((q.1-p.1).abs()<=i64::from(cap));
  assert!(c.speed<=before.speed+ACCEL&&before.speed<=c.speed+BRAKE);
  if north{assert!(q.1<=p.1)}else{assert!(q.1>=p.1)}
  if event==Event::Hold{assert_eq!(before,c);held+=1;}
  if !c.owns{assert!(q.1+HALF_LENGTH<138000||q.1-HALF_LENGTH>162000);}
  if c.index<c.route.len(){assert!(stop_budget(c.speed.saturating_sub(BRAKE))<=c.lane().length-c.progress);}
  max_speed=max_speed.max(c.speed);
  writeln!(out,"{tick},{},{},{},{},{},{}",q.0,q.1,c.speed,c.index,u8::from(c.owns),c.distance).unwrap();
  if event==Event::Arrived{arrival=tick;break;}
 }
 assert!(arrival>0&&held>0);
 assert_eq!(c.distance,72000);assert_eq!(c.speed,0);assert!(!c.owns);
 assert_eq!((c.grants,c.releases),(1,1));
 assert_eq!(c.position(),if north{(93750,94000)}else{(90250,166000)});
 writeln!(out,"OCP_N04_CAR seed={seed} north={} arrival_tick={arrival} held_ticks={held} distance_mm={} max_speed_mm_s={} grants={} releases={}",u8::from(north),c.distance,max_speed*20,c.grants,c.releases).unwrap();
 out
}
pub fn fixture(seed:u64)->String{format!("{}{}",run(seed,false),run(seed,true))}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn both_directions(){for seed in [1,2,3]{assert_eq!(fixture(seed),fixture(seed));}}
 #[test]fn invalid_route(){assert!(Car::new(&["lane-south/S>lane-south/N"],300).is_err());assert!(Car::new(&[SOUTH[0],NORTH[0]],300).is_err());assert!(Car::new(&SOUTH,401).is_err());}
 #[test]fn blocked_gate_and_rollback(){
  let mut c=Car::new(&NORTH,300).unwrap();let before=c.clone();
  assert_eq!(c.step(true),Ok(Event::Hold));assert_eq!(c,before);
  c.step(false).unwrap();assert!(c.owns);let before=c.clone();
  assert!(c.step(true).is_err());assert_eq!(c,before);
 }
 #[test]fn stopping_budget(){assert_eq!(stop_budget(0),0);assert_eq!(stop_budget(10),10);assert_eq!(stop_budget(25),45);assert_eq!(stop_budget(400),8200);}
}

// C08 following baseline: two cars on the verified straight RD01 lane.
// Treat the leader's pre-tick rear as a stationary obstacle. This is
// intentionally conservative; no passing, reaction delay or lane changes.
const BUMPER_GAP:u32=1000;
const CENTER_GAP:u32=2*HALF_LENGTH as u32+BUMPER_GAP;
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
struct FollowerCar{progress:u32,speed:u32,cap:u32}
impl FollowerCar{
 fn advance(self,limit:u32)->Result<Self,&'static str>{
  if self.progress>limit||self.speed>self.cap||!(250..=400).contains(&self.cap){return Err("invalid following state")}
  let remaining=limit-self.progress;
  let high=(self.speed+ACCEL).min(self.cap);
  let low=self.speed.saturating_sub(BRAKE);
  let v=(low..=high).rev().find(|&v|stop_budget(v)<=remaining).ok_or("following stop infeasible")?;
  Ok(Self{progress:self.progress+v,speed:v,..self})
 }
}
#[derive(Clone,Debug,PartialEq,Eq)]
struct Following{lead:FollowerCar,tail:FollowerCar,tick:u32,min_gap:u32,holds:u32,braking:u32}
impl Following{
 fn new(seed:u64)->Self{
  let cap=|id|250+super::draw(seed,"traffic/v1",id,"follow-cap",0,151).unwrap() as u32;
  Self{lead:FollowerCar{progress:10000,speed:0,cap:cap("R01/veh/000001")},tail:FollowerCar{progress:0,speed:0,cap:cap("R01/veh/000002")},tick:0,min_gap:10000-2*HALF_LENGTH as u32,holds:0,braking:0}
 }
 fn step(&mut self,lead_limit:u32)->Result<(),&'static str>{
  let lane=LANES.iter().find(|l|l.id==SOUTH[0]).ok_or("missing approach lane")?;
  if lane.exclusive||lead_limit>lane.length{return Err("invalid lead limit")}
  let tail_limit=self.lead.progress.checked_sub(CENTER_GAP).ok_or("invalid leader gap")?;
  let mut next=self.clone();
  next.tick=next.tick.checked_add(1).ok_or("tick overflow")?;
  if next.tick>10000{return Err("fixture horizon")}
  next.lead=self.lead.advance(lead_limit)?;
  next.tail=self.tail.advance(tail_limit)?;
  // Conservative swept intervals cannot overlap even if the leader
  // fails to move on this tick.
  if next.tail.progress+CENTER_GAP>self.lead.progress{return Err("following swept gap")}
  let gap=next.lead.progress-next.tail.progress-2*HALF_LENGTH as u32;
  next.min_gap=next.min_gap.min(gap);
  if next.tail.speed==0{next.holds+=1;}
  if next.tail.speed<self.tail.speed{next.braking+=1;}
  *self=next;Ok(())
 }
}
fn following_case(seed:u64,temporary:bool)->String{
 let mut f=Following::new(seed);
 let mut out=format!("OCP_FOLLOW_TRACE seed={seed} temporary={} graph={GRAPH_SHA}\n",u8::from(temporary));
 let mut stopped=0;
 let mut resumed=false;
 for tick in 1..=1000{
  let before=f.clone();
  let limit=if temporary&&tick<=250{20000}else{40000};
  f.step(limit).unwrap();
  for (a,b) in [(before.lead,f.lead),(before.tail,f.tail)]{
   assert!(b.speed<=a.speed+ACCEL&&a.speed<=b.speed+BRAKE);
   assert_eq!(b.progress-a.progress,b.speed);
  }
  assert!(f.lead.progress-f.tail.progress>=CENTER_GAP);
  if temporary&&tick<=250&&f.lead.progress==20000&&f.lead.speed==0&&f.tail.progress==20000-CENTER_GAP&&f.tail.speed==0{stopped+=1;}
  if temporary&&tick>250&&f.tail.progress>20000-CENTER_GAP{resumed=true;}
  writeln!(out,"{tick},{},{},{},{},{}",f.lead.progress,f.tail.progress,f.lead.speed,f.tail.speed,f.lead.progress-f.tail.progress-2*HALF_LENGTH as u32).unwrap();
  if f.lead.progress==40000&&f.tail.progress==40000-CENTER_GAP&&f.lead.speed==0&&f.tail.speed==0{break;}
 }
 assert_eq!((f.lead.progress,f.tail.progress),(40000,40000-CENTER_GAP));
 assert_eq!((f.lead.speed,f.tail.speed),(0,0));
 assert!(f.min_gap>=BUMPER_GAP&&f.braking>0);
 if temporary{assert!(stopped>0&&resumed);}
 writeln!(out,"OCP_RD01_FOLLOW seed={seed} temporary={} ticks={} min_bumper_gap_mm={} tail_holds={} tail_braking_ticks={} temporary_queue_ticks={stopped} resumed={}",u8::from(temporary),f.tick,f.min_gap,f.holds,f.braking,u8::from(resumed)).unwrap();
 out
}
pub fn following_fixture(seed:u64)->String{format!("{}{}",following_case(seed,false),following_case(seed,true))}
#[cfg(test)]
mod following_tests{
 use super::*;
 #[test]fn queued_and_restart(){for seed in [1,2,3]{assert_eq!(following_fixture(seed),following_fixture(seed));}}
 #[test]fn bad_snapshot_rolls_back(){
  let mut f=Following::new(1);
  let before=f.clone();assert!(f.step(9000).is_err());assert_eq!(f,before);
  f.tail.progress=9000;let before=f.clone();assert!(f.step(40000).is_err());assert_eq!(f,before);
 }
 #[test]fn impossible_braking_rejected(){
  let c=FollowerCar{progress:1000,speed:400,cap:400};
  assert!(c.advance(1100).is_err());
 }
}
