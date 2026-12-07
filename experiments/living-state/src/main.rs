//! L1 discrete-state probe. No real navigation, collision or rendering.
#[path = "../../geometry-fixtures/src/lib.rs"]
#[allow(dead_code)]
mod geometry;
mod input;
mod route;
mod world;
mod pedestrian;
mod navigation;
mod vehicle;
use std::cell::RefCell;
use std::fmt::Write;

const IDS: [&str; 3] = ["R01/ped/000001","R01/ped/000002","R01/veh/000001"];
const MAX_TICKS: u32 = 1200;
#[derive(Clone, Debug, PartialEq, Eq)]
struct Actor { id: String, activity: u64, dwell: u64, phase: u64 }

fn draw(root: u64, domain: &str, id: &str, purpose: &str, index: u32, bound: u64) -> Result<u64,&'static str> {
    if bound == 0 { return Err("zero bound"); }
    let threshold = bound.wrapping_neg() % bound;
    for attempt in 0..64 {
        let key = format!("{id}/{purpose}/{index}/{attempt}");
        let v = geometry::seed_v1(root,domain,&key);
        if v >= threshold { return Ok(v % bound); }
    }
    Err("draw budget exhausted")
}

fn init(root: u64, ids: &[&str]) -> Result<Vec<Actor>, &'static str> {
    let mut sorted = ids.to_vec();
    sorted.sort_unstable();
    if sorted.windows(2).any(|p| p[0]==p[1]) {return Err("duplicate ID");}
    sorted.into_iter().map(|id| {
        let (domain,purpose) = if id.starts_with("R01/ped/") {("population/v1","activity")} else if id.starts_with("R01/veh/") {("traffic/v1","variant")} else {return Err("invalid ID");};
        if id.matches('/').count()!=2 {return Err("invalid ID");}
        let suffix=id.rsplit('/').next().unwrap_or("");
        if suffix.len()!=6 || !suffix.bytes().all(|b| b.is_ascii_digit()) || suffix=="000000" {return Err("invalid ID");}
        let activity=draw(root,domain,id,purpose,0,8)?;
        let dwell=4*(1+draw(root,"routine/v1",id,"dwell",0,8)?);
        Ok(Actor{id:id.to_owned(),activity,dwell,phase:0})
    }).collect()
}

// Synthetic phase progression tests tick scheduling only; not a behavioral policy.
fn advance(actors:&mut [Actor],tick:u32) {
    if tick%4!=0 {return;}
    for a in actors {
        if u64::from(tick)%a.dwell==0 {a.phase=(a.phase+1)%3;}
    }
}
fn trace(root:u64,ticks:u32)->Result<String,&'static str>{
    if ticks>MAX_TICKS {return Err("tick budget");}
    let mut actors=init(root,&IDS)?;
    let mut out=format!("OCP-LIVING-STATE-V0 seed={root} ticks={ticks} hz=20\n");
    for t in 0..=ticks {
        if t!=0 {advance(&mut actors,t);}
        for a in &actors {
            writeln!(&mut out,"{t},{},{},{},{}",a.id,a.activity,a.dwell,a.phase).unwrap();
        }
    }
    out.push_str(&input::fixture());
    out.push_str(&route::fixture());
    out.push_str(&world::fixture(root)?);
    out.push_str(&pedestrian::fixture(root)?);
    out.push_str(&navigation::fixture());
    out.push_str(&navigation::goal_fixture(root));
    out.push_str(&navigation::shared_fixture(root));
    out.push_str(&vehicle::fixture(root));
    out.push_str(&vehicle::following_fixture(root));
    out.push_str(&navigation::mixed_fixture(root));
    out.push_str(&navigation::live_fixture(root));
    Ok(out)
}

thread_local! { static TRACE: RefCell<Vec<u8>> = const {RefCell::new(Vec::new())}; }
#[unsafe(no_mangle)]
pub extern "C" fn trace_prepare(root:u64,ticks:u32)->u32 {
    TRACE.with(|b|{
        let mut b=b.borrow_mut();
        b.clear();
        if let Ok(s)=trace(root,ticks){*b=s.into_bytes();}
        b.len() as u32
    })
}
#[unsafe(no_mangle)]
pub extern "C" fn trace_byte(index:u32)->u32 {
    TRACE.with(|b|b.borrow().get(index as usize).map_or(256,|v|u32::from(*v)))
}
#[cfg(not(target_arch="wasm32"))]
fn main(){
    let args:Vec<_>=std::env::args().collect();
    assert_eq!(args.len(),3);
    let root=args[1].parse().expect("u64 seed");
    let ticks=args[2].parse().expect("u32 ticks");
    print!("{}",trace(root,ticks).expect("valid trace"));
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn independent_seed_vectors(){
        assert_eq!(geometry::seed_v1(1,"population/v1","R01/ped/000001/activity/0/0"),0xab7ee60b9ea02792);
        assert_eq!(geometry::seed_v1(2,"routine/v1","R01/ped/000001/dwell/0/0"),0x3b565acc464e40a5);
        assert_eq!(geometry::seed_v1(3,"traffic/v1","R01/veh/000001/variant/0/0"),0xa2a1c98895714f8e);
    }
    #[test] fn order_and_unrelated_actor(){
        let a=init(1,&IDS).unwrap();
        assert_eq!(a,init(1,&[IDS[2],IDS[0],IDS[1]]).unwrap());
        let b=init(1,&["R01/ped/000003",IDS[2],IDS[0],IDS[1]]).unwrap();
        for x in a {assert_eq!(Some(&x),b.iter().find(|y|y.id==x.id));}
    }
    #[test] fn reset_and_seed_variation(){
        assert_eq!(trace(1,1200),trace(1,1200));
        assert_ne!(init(1,&IDS),init(2,&IDS));
    }
    #[test] fn negative_inputs(){
        assert!(draw(1,"test",IDS[0],"test",0,0).is_err());
        assert!(init(1,&[IDS[0],IDS[0]]).is_err());
        for id in ["R01/ped/1","R01/ped/000000","R01/other/000001","R01/ped/x00001","R01/ped/foo/000001"] {
            assert!(init(1,&[id]).is_err(),"{id}");
        }
        assert!(trace(1,1201).is_err());
        assert_eq!(trace_prepare(1,0)>0,true);
        assert_eq!(trace_prepare(1,1201),0);
        assert_eq!(trace_byte(0),256);
    }
    #[test] fn cadence(){
        let mut a=init(1,&IDS).unwrap();
        let original=a.clone();
        advance(&mut a,1);
        assert_eq!(a,original);
        for tick in 2..=32 {advance(&mut a,tick);}
        for x in a {assert_eq!(x.phase,(32/x.dwell)%3);}
    }
}
