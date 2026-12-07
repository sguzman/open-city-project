//! Isolated directed route progress fixture. One actor per route.
#[derive(Clone,Copy,Debug)]
pub struct Edge {pub id:&'static str,pub x:i64,pub start:i64,pub end:i64,pub vehicle:bool}
include!(env!("OCP_RD01_GRAPH_RS"));
#[derive(Clone,Debug,PartialEq,Eq)]
pub(crate) struct Traveller {edge:usize,progress:i64,remainder:i64}
impl Traveller{
 pub(crate) fn new(id:&str,vehicle:bool)->Result<Self,&'static str>{
  let edge=EDGES.iter().position(|e|e.id==id&&e.vehicle==vehicle).ok_or("invalid route or mode")?;
  Ok(Self{edge,progress:0,remainder:0})
 }
 pub(crate) fn advance(&mut self,speed:i64)->Result<(),&'static str>{
  if !(0..=10000).contains(&speed){return Err("speed range")}
  let e=EDGES[self.edge];let length=(e.end-e.start).abs();
  let total=speed+self.remainder;
  self.progress=(self.progress+total/20).min(length);
  self.remainder=if self.progress==length{0}else{total%20};
  Ok(())
 }
 pub(crate) fn position(&self)->(i64,i64){let e=EDGES[self.edge];(e.x,e.start+(e.end-e.start).signum()*self.progress)}
 pub(crate) fn edge_id(&self)->&'static str{EDGES[self.edge].id}
 pub(crate) fn remainder(&self)->i64{self.remainder}
 pub(crate) fn arrived(&self)->bool{let e=EDGES[self.edge];self.progress==(e.end-e.start).abs()}
 pub(crate) fn reverse_walk(&mut self)->Result<(),&'static str>{
  let e=EDGES[self.edge];
  if e.vehicle||!self.arrived(){return Err("invalid reversal")}
  let reverse=EDGES.iter().position(|r|!r.vehicle&&r.x==e.x&&r.start==e.end&&r.end==e.start).ok_or("missing reverse edge")?;
  self.edge=reverse;self.progress=0;self.remainder=0;Ok(())
 }
}
pub fn fixture()->String{
 let mut a=Traveller::new("walk-west/N>walk-west/S",false).unwrap();
 let mut b=Traveller::new("lane-north/S>lane-north/N",true).unwrap();
 let mut out=format!("OCP-ROUTE-STATE-V0 graph={GRAPH_SHA}\n");
 for t in 0..=1200{
  if t!=0{a.advance(1333).unwrap();b.advance(7777).unwrap();}
  let (ax,ay)=a.position();let(bx,by)=b.position();
  out.push_str(&format!("{t},{ax},{ay},{bx},{by},{},{}\n",a.remainder,b.remainder));
 }
 assert_eq!(a.position(),(83700,134000));assert_eq!(b.position(),(93750,94000));
 out
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn route_repeat(){assert_eq!(fixture(),fixture());}
 #[test]fn graph_identity(){assert_eq!(EDGES.len(),6);assert_eq!(GRAPH_SHA.len(),64);}
 #[test]fn wrong_direction_mode(){assert!(Traveller::new("lane-north/N>lane-north/S",true).is_err());assert!(Traveller::new("lane-north/S>lane-north/N",false).is_err());assert!(Traveller::new("E01",true).is_err());}
 #[test]fn clamp_and_reverse(){let mut a=Traveller::new("lane-north/S>lane-north/N",true).unwrap();a.advance(7777).unwrap();assert_eq!(a.position(),(93750,133612));let before=a.clone();assert!(a.advance(-1).is_err());assert_eq!(a,before);for _ in 0..200{a.advance(10000).unwrap();}assert_eq!(a.position(),(93750,94000));assert_eq!(a.remainder,0);}
}
