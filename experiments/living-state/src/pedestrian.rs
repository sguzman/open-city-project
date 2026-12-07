//! Single-pedestrian baseline. Injected obstruction, not a physical sensor.
use super::{draw,route};
use std::fmt::Write;
const ID:&str="R01/ped/000001";
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
enum Phase{Travel,Wait,Dwell,Replan}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
enum Action{Move,Hold,Reverse}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
struct Policy{phase:Phase,since:u32,deadline:u32,action:Action,last_seen:Option<u32>,decisions:u32}
#[derive(Clone,Copy)]
struct Observation{tick:u32,blocked:bool,arrived:bool}
fn decide(mut p:Policy,o:Observation,dwell:u32)->(Policy,Action){
 p.decisions+=1;
 if o.blocked{p.last_seen=Some(o.tick);}
 else if p.last_seen.is_some_and(|t|o.tick.saturating_sub(t)>80){p.last_seen=None;}
 let action=match p.phase{
  Phase::Travel if o.arrived=>{p.phase=Phase::Dwell;p.deadline=o.tick+dwell;Action::Hold}
  Phase::Travel if o.blocked=>{p.phase=Phase::Wait;p.since=o.tick;Action::Hold}
  Phase::Travel=>Action::Move,
  Phase::Wait if !o.blocked=>{p.phase=Phase::Travel;Action::Move}
  Phase::Wait if o.tick-p.since>=80=>{p.phase=Phase::Replan;Action::Hold}
  Phase::Wait=>Action::Hold,
  Phase::Replan if !o.blocked=>{p.phase=Phase::Travel;Action::Move}
  Phase::Replan=>Action::Hold,
  Phase::Dwell if o.tick>=p.deadline&&!o.blocked=>{p.phase=Phase::Travel;Action::Reverse}
  Phase::Dwell=>Action::Hold,
 };
 p.action=if action==Action::Reverse{Action::Move}else{action};
 (p,action)
}
#[derive(Clone,Debug,PartialEq,Eq)]
struct Ped{path:route::Traveller,policy:Policy,tick:u32,speed:i64,dwell:u32,arrivals:u32,reversals:u32,failures:u32}
impl Ped{
 fn new(seed:u64)->Result<Self,&'static str>{
  Ok(Self{path:route::Traveller::new("walk-west/N>walk-west/S",false)?,policy:Policy{phase:Phase::Travel,since:0,deadline:0,action:Action::Move,last_seen:None,decisions:0},tick:0,speed:1000+draw(seed,"routine/v1",ID,"speed",0,501)? as i64,dwell:20+4*draw(seed,"routine/v1",ID,"endpoint-dwell",0,11)? as u32,arrivals:0,reversals:0,failures:0})
 }
 fn step(&mut self,blocked:bool,inject_bad:bool)->Result<(),&'static str>{
  let t=self.tick.checked_add(1).ok_or("tick overflow")?;
  if t>10000{return Err("fixture horizon")}
  let mut next=self.clone();
  next.tick=t;
  let decision=t%4==0;
  let (policy,mut action)=if decision{decide(self.policy,Observation{tick:t,blocked,arrived:self.path.arrived()},self.dwell)}else{(self.policy,self.policy.action)};
  // Inject a deliberately invalid reversal on a decision tick.
  if inject_bad{action=Action::Reverse;}
  let result=(||->Result<(),&'static str>{
   if inject_bad{return Err("injected invalid intent")}
   next.policy=policy;
   match action{
    Action::Reverse=>{if blocked{return Err("blocked reversal")}next.path.reverse_walk()?;next.reversals+=1;}
    Action::Move if !blocked=>{
     let arrived=next.path.arrived();
     next.path.advance(next.speed)?;
     if !arrived&&next.path.arrived(){next.arrivals+=1;}
    }
    _=>{}
   }
   Ok(())
  })();
  if result.is_err(){next=self.clone();next.tick=t;next.failures+=1;}
  *self=next;Ok(())
 }
}
fn run(seed:u64,kind:u32)->Result<(Ped,String),&'static str>{
 let mut p=Ped::new(seed)?;
 let mut out=format!("OCP-PED-FSM-V0 seed={seed} case={kind} speed={} dwell={}\n",p.speed,p.dwell);
 // 2400 ticks allow both 40m legs even at the minimum speed.
 for t in 1..=2400{
  let blocked=match kind{1=>(101..=160).contains(&t),2=>t>=101,_=>false};
  let before=p.clone();
  p.step(blocked,kind==3&&t==40)?;
  if blocked{assert_eq!(p.path,before.path);}
  if kind==3&&t==40{assert_eq!(p.policy,before.policy);assert_eq!(p.path,before.path);}
  let (x,y)=p.path.position();
  writeln!(out,"{t},{x},{y},{:?},{},{},{},{}",p.policy.phase,p.arrivals,p.reversals,p.failures,p.policy.decisions).unwrap();
 }
 match kind{0=>assert!(p.arrivals>=2&&p.reversals>=1),1=>assert!(p.arrivals>=2),2=>{assert_eq!(p.policy.phase,Phase::Replan);assert_eq!(p.arrivals,0)},3=>assert_eq!(p.failures,1),_=>return Err("case")}
 Ok((p,out))
}
pub fn fixture(seed:u64)->Result<String,&'static str>{
 let mut result=String::new();
 for kind in 0..4{let (_,trace)=run(seed,kind)?;result.push_str(&trace);}
 Ok(result)
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn scenarios(){for seed in [1,2,3]{for kind in 0..4{run(seed,kind).unwrap();}}}
 #[test]fn replay(){assert_eq!(fixture(1),fixture(1));}
 #[test]fn host_holds_between_decisions(){let mut p=Ped::new(1).unwrap();let before=p.path.clone();p.step(true,false).unwrap();assert_eq!(p.path,before);}
 #[test]fn reverse_constraints(){let mut p=route::Traveller::new("walk-west/N>walk-west/S",false).unwrap();assert!(p.reverse_walk().is_err());for _ in 0..800{p.advance(1000).unwrap();}assert!(p.arrived());let before=p.position();p.reverse_walk().unwrap();assert_eq!(p.position(),before);let mut v=route::Traveller::new("lane-north/S>lane-north/N",true).unwrap();for _ in 0..80{v.advance(10000).unwrap();}assert!(v.arrived());assert!(v.reverse_walk().is_err());}
}
