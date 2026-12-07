//! Bounded input transaction fixture, independent of rendering and routing.
#[derive(Clone,Debug,PartialEq,Eq)]
pub struct Command { pub tick:u32,pub actor:usize,pub sequence:u32,pub axis:i16 }
#[derive(Clone,Debug,PartialEq,Eq)]
pub struct State { pub tick:u32,pub positions:Vec<i64>,pub last_sequence:Vec<u32>,pub remainder:Vec<i64> }
// Both the synthetic input fixture and the route-bound world use this validation.
pub fn validate_batch(next:u32,last_sequence:&[u32],commands:&[Command])->Result<Vec<Command>, &'static str>{
 let mut ordered=commands.to_vec();
 ordered.sort_by_key(|c|(c.actor,c.sequence));
 let mut previous=None;
 for c in &ordered{
  if c.tick!=next{return Err("wrong tick")}
  if c.actor>=last_sequence.len(){return Err("unknown actor")}
  if previous==Some(c.actor){return Err("multiple commands")}
  if c.sequence<=last_sequence[c.actor]{return Err("stale sequence")}
  if !(-1000..=1000).contains(&c.axis){return Err("axis range")}
  previous=Some(c.actor);
 }
 Ok(ordered)
}
impl State {
 pub fn new(n:usize)->Self { Self{tick:0,positions:vec![0;n],last_sequence:vec![0;n],remainder:vec![0;n]} }
 pub fn step(&mut self,commands:&[Command])->Result<(), &'static str>{
  let next=self.tick.checked_add(1).ok_or("tick overflow")?;
  let mut staged=self.clone();
  for c in validate_batch(next,&self.last_sequence,commands)?{
   // Synthetic 1 mm/s per axis unit, fixed 20 Hz. Truncation toward zero
   // with signed remainder retained, no motion on missing command.
   let total=i64::from(c.axis)+self.remainder[c.actor];
   staged.positions[c.actor]=self.positions[c.actor].checked_add(total/20).ok_or("position overflow")?;
   staged.remainder[c.actor]=total%20;
   staged.last_sequence[c.actor]=c.sequence;
  }
  staged.tick=next;*self=staged;Ok(())
 }
}
pub fn fixture()->String{
 let mut s=State::new(2);
 let mut out=String::from("OCP-INPUT-TRANSACTION-V0\n");
 for tick in 1..=120{
  let commands=[Command{tick,actor:1,sequence:tick,axis:-333},Command{tick,actor:0,sequence:tick,axis:777}];
  if tick==60{
   let before=s.clone();
   let mut bad=commands.clone();bad[0].axis=1001;
   assert_eq!(s.step(&bad),Err("axis range"));assert_eq!(s,before);
   out.push_str("rollback=60\n");
  }
  s.step(&commands).unwrap();
  out.push_str(&format!("{},{},{},{},{},{}\n",s.tick,s.positions[0],s.positions[1],s.remainder[0],s.remainder[1],s.last_sequence[0]));
 }
 assert_eq!(s.positions,[4662,-1998]);assert_eq!(s.remainder,[0,0]);
 out
}
#[cfg(test)]
mod tests{
 use super::*;
 fn command()->Command{Command{tick:1,actor:0,sequence:1,axis:777}}
 #[test]fn fixture_repeat(){assert_eq!(fixture(),fixture());}
 #[test]fn order_independent(){let mut a=State::new(2);let mut b=a.clone();let x=command();let y=Command{actor:1,..x.clone()};a.step(&[x.clone(),y.clone()]).unwrap();b.step(&[y,x]).unwrap();assert_eq!(a,b);}
 #[test]fn invalid_atomic(){for bad in [Command{tick:0,..command()},Command{actor:2,..command()},Command{sequence:0,..command()},Command{axis:-1001,..command()}]{let mut s=State::new(2);let before=s.clone();assert!(s.step(&[command(),bad]).is_err());assert_eq!(s,before);}}
 #[test]fn duplicate_and_stale(){let mut s=State::new(1);let before=s.clone();assert!(s.step(&[command(),command()]).is_err());assert_eq!(s,before);s.step(&[command()]).unwrap();let before=s.clone();assert!(s.step(&[Command{tick:2,..command()}]).is_err());assert_eq!(s,before);}
 #[test]fn overflow(){let mut s=State::new(1);s.positions[0]=i64::MAX;let before=s.clone();assert_eq!(s.step(&[command()]),Err("position overflow"));assert_eq!(s,before);s.tick=u32::MAX;assert_eq!(s.step(&[]),Err("tick overflow"));}
 #[test]fn neutral(){let mut s=State::new(1);s.step(&[command()]).unwrap();let p=s.positions.clone();s.step(&[]).unwrap();assert_eq!(s.positions,p);}
}
