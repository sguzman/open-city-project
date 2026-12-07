//! Versioned, route-bound state fixture. No ECS or dynamic collision.
use super::{draw,init,input,route};
use std::fmt::Write;
const CONTENT_REVISION:&str="640d5a811a8917da9c4fb7b27f5ae15ac2b016f0";
const TICK_HZ:u32=20;
#[derive(Clone,Copy)]
struct ActorSpec<'a>{id:&'a str,edge:&'a str}
#[derive(Clone,Copy)]
struct Scenario<'a>{
 schema:u32,generator:u32,region:&'a str,content_revision:&'a str,graph:&'a str,
 seed:&'a str,tick_hz:u32,actors:&'a [ActorSpec<'a>]
}
#[derive(Clone,Debug,PartialEq,Eq)]
struct ActorState{id:String,route:route::Traveller,speed_cap:i64}
#[derive(Clone,Debug,PartialEq,Eq)]
struct World{root:u64,tick:u32,actors:Vec<ActorState>,last_sequence:Vec<u32>}
#[derive(Clone,Copy)]
struct Intent<'a>{tick:u32,actor:&'a str,sequence:u32,throttle:i16}
impl World{
 fn new(spec:Scenario<'_>)->Result<Self,&'static str>{
  if spec.schema!=1||spec.generator!=1||spec.region!="R01"||spec.tick_hz!=TICK_HZ{return Err("scenario version")}
  if spec.content_revision!=CONTENT_REVISION||spec.graph!=route::GRAPH_SHA{return Err("content identity")}
  let root=spec.seed.parse::<u64>().map_err(|_|"seed syntax")?;
  if root.to_string()!=spec.seed{return Err("seed syntax")}
  if spec.actors.is_empty()||spec.actors.len()>4{return Err("population limit")}
  let ids:Vec<_>=spec.actors.iter().map(|a|a.id).collect();
  let validated=init(root,&ids)?;
  let mut actors:Vec<ActorState>=Vec::new();
  for a in validated{
   let actor_spec=spec.actors.iter().find(|x|x.id==a.id).ok_or("missing actor")?;
   let vehicle=a.id.starts_with("R01/veh/");
   let path=route::Traveller::new(actor_spec.edge,vehicle)?;
   // All six edges belong to four disjoint straight corridors.
   // Opposite directions of a sidewalk still share its physical corridor.
   if actors.iter().any(|b|b.route.position().0==path.position().0){return Err("occupied corridor")}
   let speed_cap=if vehicle{5000+draw(root,"traffic/v1",&a.id,"speed",0,3001)? as i64}
       else{1000+draw(root,"routine/v1",&a.id,"speed",0,501)? as i64};
   actors.push(ActorState{id:a.id,route:path,speed_cap});
  }
  let count=actors.len();
  Ok(Self{root,tick:0,actors,last_sequence:vec![0;count]})
 }
 fn step(&mut self,intents:&[Intent<'_>])->Result<(),&'static str>{
  let next=self.tick.checked_add(1).ok_or("tick overflow")?;
  let commands=intents.iter().map(|c|{
   let actor=self.actors.iter().position(|a|a.id==c.actor).ok_or("unknown actor ID")?;
   if c.throttle<0{return Err("reverse forbidden")}
   Ok(input::Command{tick:c.tick,actor,sequence:c.sequence,axis:c.throttle})
  }).collect::<Result<Vec<_>,&'static str>>()?;
  let ordered=input::validate_batch(next,&self.last_sequence,&commands)?;
  let mut staged=self.clone();
  for c in ordered{
   let a=&mut staged.actors[c.actor];
   // Integer speed quantization is intentional in this forward-only fixture.
   let speed=a.speed_cap*i64::from(c.axis)/1000;
   a.route.advance(speed)?;
   staged.last_sequence[c.actor]=c.sequence;
  }
  staged.tick=next;
  *self=staged;
  Ok(())
 }
 fn write_state(&self,out:&mut String){
  write!(out,"{}",self.tick).unwrap();
  for (a,seq) in self.actors.iter().zip(&self.last_sequence){
   let (x,y)=a.route.position();
   write!(out,",{},{},{},{},{},{},{}",a.id,a.route.edge_id(),x,y,a.route.remainder(),a.speed_cap,seq).unwrap();
  }
  out.push('\n');
 }
}
const ACTORS:[ActorSpec<'static>;2]=[
 ActorSpec{id:"R01/ped/000001",edge:"walk-west/N>walk-west/S"},
 ActorSpec{id:"R01/veh/000001",edge:"lane-north/S>lane-north/N"}
];
fn scenario<'a>(seed:&'a str,actors:&'a [ActorSpec<'a>])->Scenario<'a>{
 Scenario{schema:1,generator:1,region:"R01",content_revision:CONTENT_REVISION,graph:route::GRAPH_SHA,seed,tick_hz:TICK_HZ,actors}
}
fn commands(tick:u32)->[Intent<'static>;2]{
 [Intent{tick,actor:ACTORS[1].id,sequence:tick,throttle:1000},
  Intent{tick,actor:ACTORS[0].id,sequence:tick,throttle:1000}]
}
pub fn fixture(root:u64)->Result<String,&'static str>{
 let seed=root.to_string();
 let mut world=World::new(scenario(&seed,&ACTORS))?;
 let mut out=format!("OCP-WORLD-STATE-V0 schema=1 generator=1 region=R01 revision={CONTENT_REVISION} graph={} seed={} hz={TICK_HZ}\n",route::GRAPH_SHA,world.root);
 world.write_state(&mut out);
 for tick in 1..=1200{
  let valid=commands(tick);
  if tick==60{
   let before=world.clone();
   let mut bad=valid;bad[0].throttle=1001;
   assert_eq!(world.step(&bad),Err("axis range"));
   assert_eq!(world,before);
   out.push_str("rollback=60\n");
  }
  if tick==61{
   // Missing input is neutral for both actors, without consuming a sequence.
   let before=world.clone();
   world.step(&[])?;
   assert_eq!(world.actors,before.actors);
   assert_eq!(world.last_sequence,before.last_sequence);
  }else{world.step(&valid)?;}
  world.write_state(&mut out);
 }
 assert_eq!(world.actors[0].route.position(),(83700,134000));
 assert_eq!(world.actors[1].route.position(),(93750,94000));
 Ok(out)
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn replay(){for seed in [1,2,3]{assert_eq!(fixture(seed),fixture(seed));}}
 #[test]fn scenario_identity(){
  let good=scenario("1",&ACTORS);
  for bad in [Scenario{schema:2,..good},Scenario{generator:2,..good},Scenario{tick_hz:30,..good},Scenario{region:"R02",..good},Scenario{content_revision:"bad",..good},Scenario{graph:"bad",..good},Scenario{seed:"01",..good},Scenario{seed:"-1",..good},Scenario{seed:"18446744073709551616",..good}]{assert!(World::new(bad).is_err());}
 }
 #[test]fn route_and_population_validation(){
  let duplicate=[ACTORS[0],ACTORS[0]];
  assert!(World::new(scenario("1",&duplicate)).is_err());
  let wrong=[ActorSpec{edge:ACTORS[1].edge,..ACTORS[0]}];
  assert!(World::new(scenario("1",&wrong)).is_err());
  let missing=[ActorSpec{edge:"E01",..ACTORS[0]}];
  assert!(World::new(scenario("1",&missing)).is_err());
  let occupied=[ACTORS[0],ActorSpec{id:"R01/ped/000002",edge:"walk-west/S>walk-west/N"}];
  assert_eq!(World::new(scenario("1",&occupied)),Err("occupied corridor"));
 }
 #[test]fn order_and_seed(){
  let mut a=World::new(scenario("1",&ACTORS)).unwrap();
  let reverse=[ACTORS[1],ACTORS[0]];
  let mut b=World::new(scenario("1",&reverse)).unwrap();
  assert_eq!(a,b);
  let c=World::new(scenario("2",&ACTORS)).unwrap();
  assert_eq!(a.actors.iter().map(|x|x.route.position()).collect::<Vec<_>>(),c.actors.iter().map(|x|x.route.position()).collect::<Vec<_>>());
  assert_ne!(a.actors.iter().map(|x|x.speed_cap).collect::<Vec<_>>(),c.actors.iter().map(|x|x.speed_cap).collect::<Vec<_>>());
  let x=commands(1);a.step(&x).unwrap();b.step(&[x[1],x[0]]).unwrap();assert_eq!(a,b);
 }
 #[test]fn rollback_and_sequence(){
  let mut w=World::new(scenario("1",&ACTORS)).unwrap();
  let x=commands(1);
  for bad in [Intent{actor:"missing",..x[0]},Intent{tick:0,..x[0]},Intent{throttle:-1,..x[0]},Intent{throttle:1001,..x[0]},Intent{sequence:0,..x[0]},x[1]]{
   let before=w.clone();assert!(w.step(&[x[1],bad]).is_err());assert_eq!(w,before);
  }
  w.step(&x).unwrap();
  let before=w.clone();assert!(w.step(&[Intent{tick:2,..x[0]}]).is_err());assert_eq!(w,before);
  w.step(&[]).unwrap();assert_eq!(w.actors,before.actors);
 }
}
