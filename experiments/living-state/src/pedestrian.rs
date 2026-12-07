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

// Utility equivalence control: independent scoring of five candidate
// transitions, with legal-state gates and a stable tie-break by table order.
// Scores express authored priorities, not calibrated real-world preferences.
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
enum Selector{Fsm,Utility,Tree}
fn utility(mut p:Policy,o:Observation,dwell:u32)->(Policy,Action){
 p.decisions+=1;
 if o.blocked{p.last_seen=Some(o.tick);}
 else if p.last_seen.is_some_and(|t|o.tick.saturating_sub(t)>80){p.last_seen=None;}
 let travel=p.phase==Phase::Travel;
 let wait=p.phase==Phase::Wait;
 let replan=p.phase==Phase::Replan;
 let dwelling=p.phase==Phase::Dwell;
 // Default hold remains a legal fallback. Arrival takes priority over
 // a new obstruction at an endpoint, matching the reference FSM.
 let candidates=[
  (if travel&&o.arrived{100}else{-1},Phase::Dwell,Action::Hold),
  (if dwelling&&o.tick>=p.deadline&&!o.blocked{90}else{-1},Phase::Travel,Action::Reverse),
  (if wait&&o.blocked&&o.tick-p.since>=80{80}else{-1},Phase::Replan,Action::Hold),
  (if travel&&o.blocked&&!o.arrived{70}else{-1},Phase::Wait,Action::Hold),
  (if !o.blocked&&(travel&&!o.arrived||wait||replan){60}else{-1},Phase::Travel,Action::Move),
 ];
 let (mut score,mut phase,mut action)=(0,p.phase,Action::Hold);
 for (candidate,next,intent) in candidates{if candidate>score{score=candidate;phase=next;action=intent;}}
 if phase==Phase::Dwell&&p.phase!=Phase::Dwell{p.deadline=o.tick+dwell;}
 if phase==Phase::Wait&&p.phase!=Phase::Wait{p.since=o.tick;}
 p.phase=phase;
 p.action=if action==Action::Reverse{Action::Move}else{action};
 (p,action)
}


// Reactive, bounded behavior tree. A selector visits branches in priority
// order; sequences short-circuit at the first failed condition. Action
// leaves propose state changes only; the shared host owns movement.
#[derive(Clone,Copy)]
enum Condition{Travel,Wait,Replan,Dwell,Arrived,Blocked,Clear,Timeout,Deadline,NotArrived}
#[derive(Clone,Copy)]
enum Leaf{EnterDwell,EnterWait,EnterReplan,Move,Reverse,Hold}
enum Node{Selector(&'static [Node]),Sequence(&'static [Node]),Check(Condition),Act(Leaf)}
use Condition as C;
use Leaf as L;
use Node as N;
static TREE:Node=N::Selector(&[
 N::Sequence(&[N::Check(C::Travel),N::Check(C::Arrived),N::Act(L::EnterDwell)]),
 N::Sequence(&[N::Check(C::Dwell),N::Check(C::Deadline),N::Check(C::Clear),N::Act(L::Reverse)]),
 N::Sequence(&[N::Check(C::Wait),N::Check(C::Blocked),N::Check(C::Timeout),N::Act(L::EnterReplan)]),
 N::Sequence(&[N::Check(C::Travel),N::Check(C::Blocked),N::Act(L::EnterWait)]),
 N::Sequence(&[N::Check(C::Clear),N::Selector(&[
  N::Sequence(&[N::Check(C::Travel),N::Check(C::NotArrived)]),
  N::Check(C::Wait),N::Check(C::Replan)
 ]),N::Act(L::Move)]),
 N::Act(L::Hold)
]);
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
enum Outcome{Fail,Pass,Propose(LeafResult)}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
struct LeafResult{phase:Phase,action:Action,since:u32,deadline:u32}
fn evaluate(node:&Node,p:Policy,o:Observation,dwell:u32,visits:&mut u32)->Outcome{
 *visits+=1;
 match node{
  N::Selector(children)=>{
   for child in *children{let r=evaluate(child,p,o,dwell,visits);if r!=Outcome::Fail{return r;}}
   Outcome::Fail
  }
  N::Sequence(children)=>{
   for child in *children{let r=evaluate(child,p,o,dwell,visits);if r!=Outcome::Pass{return r;}}
   Outcome::Pass
  }
  N::Check(c)=>{
   let pass=match c{
    C::Travel=>p.phase==Phase::Travel,C::Wait=>p.phase==Phase::Wait,
    C::Replan=>p.phase==Phase::Replan,C::Dwell=>p.phase==Phase::Dwell,
    C::Arrived=>o.arrived,C::NotArrived=>!o.arrived,C::Blocked=>o.blocked,C::Clear=>!o.blocked,
    C::Timeout=>o.tick.saturating_sub(p.since)>=80,C::Deadline=>o.tick>=p.deadline
   };
   if pass{Outcome::Pass}else{Outcome::Fail}
  }
  N::Act(l)=>{
   let (phase,action,since,deadline)=match l{
    L::EnterDwell=>(Phase::Dwell,Action::Hold,p.since,o.tick+dwell),
    L::EnterWait=>(Phase::Wait,Action::Hold,o.tick,p.deadline),
    L::EnterReplan=>(Phase::Replan,Action::Hold,p.since,p.deadline),
    L::Move=>(Phase::Travel,Action::Move,p.since,p.deadline),
    L::Reverse=>(Phase::Travel,Action::Reverse,p.since,p.deadline),
    L::Hold=>(p.phase,Action::Hold,p.since,p.deadline)
   };
   Outcome::Propose(LeafResult{phase,action,since,deadline})
  }
 }
}
fn tree(mut p:Policy,o:Observation,dwell:u32)->(Policy,Action,u32){
 p.decisions+=1;
 if o.blocked{p.last_seen=Some(o.tick);}
 else if p.last_seen.is_some_and(|t|o.tick.saturating_sub(t)>80){p.last_seen=None;}
 let mut visits=0;
 let Outcome::Propose(r)=evaluate(&TREE,p,o,dwell,&mut visits)else{unreachable!("static fallback leaf")};
 assert!(visits<=32,"fixed tree node budget");
 p.phase=r.phase;p.since=r.since;p.deadline=r.deadline;
 p.action=if r.action==Action::Reverse{Action::Move}else{r.action};
 (p,r.action,visits)
}

#[derive(Clone,Debug,PartialEq,Eq)]
struct Ped{path:route::Traveller,policy:Policy,tick:u32,speed:i64,dwell:u32,arrivals:u32,reversals:u32,failures:u32}
impl Ped{
 fn new(seed:u64)->Result<Self,&'static str>{
  Ok(Self{path:route::Traveller::new("walk-west/N>walk-west/S",false)?,policy:Policy{phase:Phase::Travel,since:0,deadline:0,action:Action::Move,last_seen:None,decisions:0},tick:0,speed:1000+draw(seed,"routine/v1",ID,"speed",0,501)? as i64,dwell:20+4*draw(seed,"routine/v1",ID,"endpoint-dwell",0,11)? as u32,arrivals:0,reversals:0,failures:0})
 }
 fn step(&mut self,blocked:bool,inject_bad:bool)->Result<(),&'static str>{
  self.step_with(blocked,inject_bad,Selector::Fsm)
 }
 fn step_with(&mut self,blocked:bool,inject_bad:bool,selector:Selector)->Result<(),&'static str>{
  let t=self.tick.checked_add(1).ok_or("tick overflow")?;
  if t>10000{return Err("fixture horizon")}
  let mut next=self.clone();
  next.tick=t;
  let decision=t%4==0;
  let observation=Observation{tick:t,blocked,arrived:self.path.arrived()};
  let (policy,mut action)=if decision{
   match selector{Selector::Fsm=>decide(self.policy,observation,self.dwell),Selector::Utility=>utility(self.policy,observation,self.dwell),Selector::Tree=>{let(p,a,_)=tree(self.policy,observation,self.dwell);(p,a)}}
  }else{(self.policy,self.policy.action)};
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

 // Paired equivalence comparison keeps the same host and full authoritative
 // state (including route progress, memory, deadlines, counters and remainder).
fn paired(seed:u64,kind:u32)->Result<String,&'static str>{
 let mut fsm=Ped::new(seed)?;
 let mut scored=fsm.clone();
 let mut branched=fsm.clone();
 let mut tree_visits=0u32;
 let mut tree_max=0u32;
 let mut held=0u32;
 let mut replanning=0u32;
 let mut resumed=None;
 let mut scored_evaluations=0u32;
 for t in 1..=2400{
  let blocked=match kind{1=>(101..=160).contains(&t),2=>t>=101,4=>(101..=240).contains(&t),_=>false};
  let bad=kind==3&&t==40;
  let before=fsm.clone();
  if t%4==0{
   let (_,_,visits)=tree(branched.policy,Observation{tick:t,blocked,arrived:branched.path.arrived()},branched.dwell);
   tree_visits+=visits;tree_max=tree_max.max(visits);
  }
  fsm.step_with(blocked,bad,Selector::Fsm)?;
  scored.step_with(blocked,bad,Selector::Utility)?;
  branched.step_with(blocked,bad,Selector::Tree)?;
  assert_eq!(fsm,branched,"tree divergence seed={seed} case={kind} tick={t}");
  assert_eq!(fsm,scored,"policy divergence seed={seed} case={kind} tick={t}");
  if t%4==0{scored_evaluations+=5;}
  if blocked{assert_eq!(before.path,fsm.path);held+=1;}
  if fsm.policy.phase==Phase::Replan{replanning+=1;}
  if ((kind==1&&t>160)||(kind==4&&t>240))&&before.path!=fsm.path&&resumed.is_none(){resumed=Some(t);}
 }
 if kind==4{assert!(replanning>0);assert!(fsm.arrivals>=2);}
 if kind==1{assert!(resumed.is_some_and(|t|t<=164));}
 if kind==4{assert!(resumed.is_some_and(|t|t<=244));}
 let resumed=resumed.map_or(0,|t|t);
 Ok(format!("OCP_POLICY_PAIR seed={seed} case={kind} ticks=2400 equal=1 arrivals={} reversals={} blocked_hold_ticks={held} replan_ticks={replanning} first_resume_tick={resumed} rollbacks={} committed_decisions={} utility_candidate_scores={scored_evaluations} tree_node_visits={tree_visits} tree_max_visits={tree_max}\n",fsm.arrivals,fsm.reversals,fsm.failures,fsm.policy.decisions))
}

pub fn fixture(seed:u64)->Result<String,&'static str>{
 let mut result=String::new();
 for kind in 0..4{let (_,trace)=run(seed,kind)?;result.push_str(&trace);}
 for kind in 0..5{result.push_str(&paired(seed,kind)?);}
 Ok(result)
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn scenarios(){for seed in [1,2,3]{for kind in 0..4{run(seed,kind).unwrap();}}}
 #[test]fn paired_policies(){for seed in [1,2,3]{for kind in 0..5{paired(seed,kind).unwrap();}}}
 #[test]fn replay(){assert_eq!(fixture(1),fixture(1));}
 #[test]fn host_holds_between_decisions(){let mut p=Ped::new(1).unwrap();let before=p.path.clone();p.step(true,false).unwrap();assert_eq!(p.path,before);}
 #[test]fn reverse_constraints(){let mut p=route::Traveller::new("walk-west/N>walk-west/S",false).unwrap();assert!(p.reverse_walk().is_err());for _ in 0..800{p.advance(1000).unwrap();}assert!(p.arrived());let before=p.position();p.reverse_walk().unwrap();assert_eq!(p.position(),before);let mut v=route::Traveller::new("lane-north/S>lane-north/N",true).unwrap();for _ in 0..80{v.advance(10000).unwrap();}assert!(v.arrived());assert!(v.reverse_walk().is_err());}
}
