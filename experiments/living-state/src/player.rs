//! Bounded player locomotion; independent of renderer and wall clock.
include!(env!("OCP_PLAYER_CORRIDOR_RS"));
pub(crate) const ID:&str="R01/player/000001";
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
pub(crate) struct Input{pub(crate) tick:u32,pub(crate) sequence:u32,pub(crate) east:i16,pub(crate) south:i16}
#[derive(Clone,Copy,Debug,PartialEq,Eq)]
pub(crate) struct Player{pub(crate) tick:u32,pub(crate) x:i64,pub(crate) y:i64,pub(crate) heading:i32,sequence:u32}
impl Player{
 pub(crate) fn new()->Self{Self{tick:0,x:(BOUNDS[0]+BOUNDS[2])/2,y:(BOUNDS[1]+BOUNDS[3])/2,heading:180,sequence:0}}
 pub(crate) fn step(&mut self,input:Option<Input>)->Result<(),&'static str>{
  let tick=self.tick.checked_add(1).ok_or("player tick overflow")?;
  let mut n=*self;n.tick=tick;
  if let Some(i)=input{
   if i.tick!=tick||i.sequence<=self.sequence{return Err("stale or wrong tick")}
   if !(-1000..=1000).contains(&i.east)||!(-1000..=1000).contains(&i.south){return Err("player axis range")}
   // Integer normalization: use a ceiling Euclidean norm, so diagonal
   // commands cannot exceed 100mm/tick (2m/s). No fractional carry.
   let (x,y)=(i64::from(i.east),i64::from(i.south));
   let norm2=x*x+y*y;
   let mut denom=1000i64;
   while denom*denom<norm2{denom+=1;}
   let dx=100*x/denom;let dy=100*y/denom;
   n.x=(n.x+dx).clamp(BOUNDS[0],BOUNDS[2]);
   n.y=(n.y+dy).clamp(BOUNDS[1],BOUNDS[3]);
   let (dx,dy)=(n.x-self.x,n.y-self.y);
   if dx!=0||dy!=0{
    n.heading=if dx.abs()>dy.abs(){if dx>0{90}else{270}}else if dy>0{0}else{180};
   }
   n.sequence=i.sequence;
  }
  *self=n;Ok(())
 }
}
// Presentation adapters quantize device axes before authoritative ticks.
// Reject non-finite samples; rescale an authored 15% deadzone.
pub(crate) fn stick_axis(raw:f32)->i16{
 if !raw.is_finite(){return 0}
 let v=raw.clamp(-1.,1.);
 if v.abs()<=0.15{return 0}
 (v.signum()*((v.abs()-0.15)/0.85)*1000.).round().clamp(-1000.,1000.) as i16
}
pub(crate) fn movement_axes(keyboard:(i16,i16),stick:(i16,i16))->(i16,i16){
 if keyboard!=(0,0){keyboard}else{stick}
}
pub fn fixture()->String{
 use std::fmt::Write;
 let mut p=Player::new();let mut out=String::from("OCP_PLAYER_TRACE_V0\n");
 for t in 1..=1000{
  let (east,south)=match t{1..=250=>(1000,1000),251..=500=>(-1000,-1000),501..=800=>(0,-1000),_=>(0,1000)};
  let old=p;
  let i=if (450..=460).contains(&t){None}else{Some(Input{tick:t,sequence:t,east,south})};
  p.step(i).unwrap();
  assert!((p.x-old.x).pow(2)+(p.y-old.y).pow(2)<=10000);
  if i.is_none(){assert_eq!((p.x,p.y),(old.x,old.y));}
  assert!((BOUNDS[0]..=BOUNDS[2]).contains(&p.x)&&(BOUNDS[1]..=BOUNDS[3]).contains(&p.y));
  writeln!(out,"{t},{},{},{}",p.x,p.y,p.heading).unwrap();
 }
 writeln!(out,"OCP_PLAYER_DONE ticks={} bounds=pass neutral=pass",p.tick).unwrap();out
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn device_axis_contract(){
  for x in [f32::NAN,f32::INFINITY,-f32::INFINITY,0.,0.1,-0.15]{assert_eq!(stick_axis(x),0);}
  assert_eq!(stick_axis(1.),1000);assert_eq!(stick_axis(-2.),-1000);
  assert_eq!(stick_axis(0.575),500);assert_eq!(stick_axis(-0.575),-500);
  assert_eq!(movement_axes((1000,0),(0,500)),(1000,0));
  assert_eq!(movement_axes((0,0),(0,500)),(0,500));
 }
 #[test]fn repeat_and_bounds(){assert_eq!(fixture(),fixture());}
 #[test]fn invalid_atomic(){
  let mut p=Player::new();let old=p;
  for i in [Input{tick:0,sequence:1,east:0,south:0},Input{tick:1,sequence:0,east:0,south:0},Input{tick:1,sequence:1,east:1001,south:0}]{assert!(p.step(Some(i)).is_err());assert_eq!(p,old);}
  p.step(Some(Input{tick:1,sequence:1,east:0,south:1000})).unwrap();let old=p;
  assert!(p.step(Some(Input{tick:2,sequence:1,east:0,south:0})).is_err());assert_eq!(p,old);
 }
 #[test]fn isolated_from_live_traffic(){
  for seed in [1,2,3]{
   let mut scene=super::super::navigation::LiveScene::new(seed);
   for _ in 0..2000{
    let f=scene.step().unwrap();
    for (i,a) in f.actors.into_iter().enumerate(){
     let (hw,hl)=if i==0{(250,250)}else{(910,2470)};
     assert!(a.x_mm+hw<BOUNDS[0]-250||a.x_mm-hw>BOUNDS[2]+250||a.y_mm+hl<BOUNDS[1]-250||a.y_mm-hl>BOUNDS[3]+250);
    }
    if f.complete{break}
   }
   assert!(scene.frame().complete);
  }
 }
}
