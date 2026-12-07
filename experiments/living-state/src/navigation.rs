//! Deterministic shortest-path search on the pinned N04 candidate graph.
//! Routing only: no claim of actual traversal or mixed traffic safety.
#[derive(Clone,Copy,Debug)]
struct Arc{id:&'static str,from:usize,to:usize,length:u32,crossing:bool}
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
 format!("OCP_NAVIGATION_V0 graph={GRAPH_SHA} nodes={} arcs={} open_mm={} open_edges={} closed=unreachable fallback={} fallback_mm={}\n",NODES.len(),ARCS.len(),direct.distance,direct.edges.join(","),fallback.0,fallback.1.distance)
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
