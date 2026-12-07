//! First player/vehicle ownership transaction on a proven isolated parking strip.
// No steering or general road entry. Player walks in the existing corridor,
// transfers at the two checked dock points, and drives south only.
use super::{player::{Player,Input,BOUNDS,CAR_X,DOCKS,ACCESS_HALF},vehicle::manual_speed};
pub(crate) const VEHICLE_ID:&str="R01/veh/player/000001";
const CAP:u32=150; // 3m/s prototype cap; same acceleration/brake as NPCs.
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
pub(crate) enum Mode{Walking,Driving}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
pub(crate) enum Outcome{None,Entered,Exited,Denied}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
pub(crate) struct Command{pub(crate) tick:u32,pub(crate) sequence:u32,pub(crate) east:i16,pub(crate) south:i16,pub(crate) interact:bool}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
pub(crate) struct Session{
 pub(crate) player:Player,pub(crate) car_y:i64,pub(crate) speed:u32,pub(crate) mode:Mode,
 sequence:u32
}
impl Session{
 pub(crate) fn new()->Self{Self{player:Player::new(),car_y:DOCKS[0],speed:0,mode:Mode::Walking,sequence:0}}
 pub(crate) fn car_position(&self)->(i64,i64){(CAR_X,self.car_y)}
 fn docked(&self)->bool{self.speed==0&&DOCKS.contains(&self.car_y)}
 pub(crate) fn step(&mut self,command:Option<Command>,exit_clear:bool)->Result<Outcome,&'static str>{
  let tick=self.player.tick.checked_add(1).ok_or("interaction tick overflow")?;
  let mut n=*self;
  if let Some(c)=command{
   if c.tick!=tick||c.sequence<=self.sequence{return Err("stale interaction command")}
   if !(-1000..=1000).contains(&c.east)||!(-1000..=1000).contains(&c.south){return Err("interaction axis range")}
   n.sequence=c.sequence;
  }
  let interact=command.is_some_and(|c|c.interact);
  let mut outcome=Outcome::None;
  match self.mode{
   Mode::Walking=>{
    if interact{
     n.player.step(None)?;
     if self.docked()&&(self.player.y-self.car_y).abs()<=ACCESS_HALF{
      n.mode=Mode::Driving;outcome=Outcome::Entered;
     }else{outcome=Outcome::Denied;}
    }else{
     n.player.step(command.map(|c|Input{tick:c.tick,sequence:c.sequence,east:c.east,south:c.south}))?;
    }
   }
   Mode::Driving=>{
    n.player.step(None)?;
    if interact&&self.docked()&&exit_clear{
     // The only valid transfer destination is the checked sidewalk dock.
     n.player.x=(BOUNDS[0]+BOUNDS[2])/2;n.player.y=self.car_y;n.player.heading=90;
     n.mode=Mode::Walking;outcome=Outcome::Exited;
    }else{
     if interact{outcome=Outcome::Denied;}
     let throttle=if interact{0}else{command.map_or(0,|c|c.south)};
     let remaining=u32::try_from(DOCKS[1]-self.car_y).map_err(|_|"vehicle beyond dock")?;
     n.speed=manual_speed(self.speed,CAP,remaining,throttle)?;
     n.car_y+=i64::from(n.speed);
    }
   }
  }
  if !(DOCKS[0]..=DOCKS[1]).contains(&n.car_y)||n.speed>CAP||n.mode==Mode::Walking&&n.speed!=0{return Err("interaction invariant")}
  *self=n;Ok(outcome)
 }
}
fn cmd(s:&Session,east:i16,south:i16,interact:bool)->Command{
 let tick=s.player.tick+1;Command{tick,sequence:tick,east,south,interact}
}
fn record(out:&mut String,s:&Session,event:Outcome){
 use std::fmt::Write;
 writeln!(out,"{},{},{},{},{},{},{:?},{:?}",s.player.tick,s.player.x,s.player.y,s.car_position().0,s.car_y,s.speed,s.mode as u8,event,s.mode).unwrap();
}
pub fn fixture()->String{
 use std::fmt::Write;
 let mut s=Session::new();let mut out=String::from("OCP_PLAYER_DRIVE_TRACE_V0\n");
 assert_eq!(s.player.y,DOCKS[0]);
 let c=cmd(&s,0,0,true);let e=s.step(Some(c),true).unwrap();assert_eq!(e,Outcome::Entered);record(&mut out,&s,e);
 // Initial blocked exit must preserve ownership and stop.
 let c=cmd(&s,0,0,true);let e=s.step(Some(c),false).unwrap();assert_eq!(e,Outcome::Denied);assert_eq!(s.mode,Mode::Driving);record(&mut out,&s,e);
 let mut denied=1;let mut braking=0;let mut max_speed=0;let mut paused=false;let mut resumed=false;
 for t in 1..=1000{
  let before=s;
  // Attempt exit while moving; brake for a short simulated focus loss.
  let action=t==30;
  let command=if (60..=80).contains(&t){None}else{Some(cmd(&s,0,1000,action))};
  let e=s.step(command,true).unwrap();
  if action{assert_eq!(e,Outcome::Denied);denied+=1;}
  assert_eq!(s.mode,Mode::Driving);
  assert!(s.speed<=before.speed+5&&before.speed<=s.speed+10);
  assert_eq!(s.car_y-before.car_y,i64::from(s.speed));
  if s.speed<before.speed{braking+=1;}
  if (60..=80).contains(&t)&&s.speed==0{paused=true;}
  if t>80&&s.speed>0&&paused{resumed=true;}
  max_speed=max_speed.max(s.speed);
  record(&mut out,&s,e);
  if s.car_y==DOCKS[1]&&s.speed==0{break;}
 }
 assert_eq!((s.car_y,s.speed),(DOCKS[1],0));assert!(paused&&resumed&&braking>0);
 let c=cmd(&s,0,0,true);let e=s.step(Some(c),true).unwrap();assert_eq!(e,Outcome::Exited);record(&mut out,&s,e);
 assert_eq!(s.mode,Mode::Walking);assert_eq!(s.player.y,DOCKS[1]);
 // Re-enter the same car from the second checked dock.
 let c=cmd(&s,0,0,true);let e=s.step(Some(c),true).unwrap();assert_eq!(e,Outcome::Entered);record(&mut out,&s,e);
 let c=cmd(&s,0,0,true);let e=s.step(Some(c),true).unwrap();assert_eq!(e,Outcome::Exited);record(&mut out,&s,e);
 writeln!(out,"OCP_PLAYER_DRIVE_DONE ticks={} distance_mm={} max_speed_mm_s={} denied={} brake_ticks={} entries=2 exits=2",s.player.tick,s.car_y-DOCKS[0],max_speed*20,denied,braking).unwrap();
 out
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn deterministic_trip(){assert_eq!(fixture(),fixture());}
 #[test]fn out_of_range_and_stale_atomic(){
  let mut s=Session::new();let before=s;
  for c in [Command{tick:0,..cmd(&s,0,0,false)},Command{sequence:0,..cmd(&s,0,0,false)},cmd(&s,1001,0,false)]{assert!(s.step(Some(c),true).is_err());assert_eq!(s,before);}
  let c=cmd(&s,0,0,true);s.step(Some(c),true).unwrap();let before=s;
  assert!(s.step(Some(Command{tick:2,..c}),true).is_err());assert_eq!(s,before);
 }
 #[test]fn remote_entry_denied(){
  let mut s=Session::new();s.player.y=DOCKS[0]+ACCESS_HALF+1;
  let c=cmd(&s,0,0,true);assert_eq!(s.step(Some(c),true),Ok(Outcome::Denied));assert_eq!(s.mode,Mode::Walking);
 }
 #[test]fn isolated_car_sweep(){
  for seed in [1,2,3]{
   let mut scene=super::super::navigation::LiveScene::new(seed);
   for _ in 0..2000{
    let f=scene.step().unwrap();
    for (i,a) in f.actors.into_iter().enumerate(){
     let (hw,hl)=if i==0{(250,250)}else{(910,2470)};
     assert!(a.x_mm+hw<CAR_X-910||a.x_mm-hw>CAR_X+910||a.y_mm+hl<DOCKS[0]-2470||a.y_mm-hl>DOCKS[1]+2470);
    }
    if f.complete{break;}
   }
   assert!(scene.frame().complete);
  }
 }
}
