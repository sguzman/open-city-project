//! T09 bounded inspection cadence, not GPU timer or production benchmark.
use bevy::prelude::*;
const WARMUP:usize=12;
const SAMPLES:usize=60;
const CASES:[(usize,u8,&str);3]=[(0,0,"sidewalk-normal"),(4,0,"palm-normal"),(4,1,"palm-overlay")];
#[derive(Default)]
pub(crate) struct Measurement{case:usize,frames:usize,ms:Vec<f64>}
impl Measurement{
    pub(crate) fn complete(&self)->bool{self.case==CASES.len()}
    pub(crate) fn selection(&self)->(usize,u8){let(a,m,_)=CASES[self.case];(a,m)}
    // Real delta is the interval ending at this Update; discard transition
    // and warmup frames, never include screenshot encoding or key input.
    pub(crate) fn record(&mut self,delta:f64,window:&Window){
        assert!(delta.is_finite()&&delta>=0.);
        self.frames+=1;
        if self.frames<=WARMUP{return;}
        self.ms.push(delta*1000.);
        if self.ms.len()!=SAMPLES{return;}
        let (median,p95)=summarize(&self.ms);
        let raw=self.ms.iter().map(|x|format!("{x:.6}")).collect::<Vec<_>>().join(",");
        info!("OCP_T09_FRAME_INTERVAL case={} samples={} warmup={} physical_width={} physical_height={} median_ms={:.6} p95_ms={:.6} raw_ms={}",CASES[self.case].2,SAMPLES,WARMUP,window.physical_width(),window.physical_height(),median,p95,raw);
        self.case+=1;self.frames=0;self.ms.clear();
        if self.complete(){info!("OCP_T09_FRAME_INTERVAL_COMPLETE cases=3 samples_per_case=60");}
    }
}
fn summarize(ms:&[f64])->(f64,f64){
    assert!(!ms.is_empty()&&ms.iter().all(|x|x.is_finite()&&*x>=0.));
    let mut sorted=ms.to_vec();sorted.sort_by(f64::total_cmp);
    let n=sorted.len();let median=(sorted[(n-1)/2]+sorted[n/2])/2.;
    let p95=sorted[(95*n).div_ceil(100)-1];
    (median,p95)
}
#[cfg(test)]
mod tests{
    use super::*;
    #[test]fn exact_statistics(){let v:Vec<_>=(1..=60).rev().map(f64::from).collect();assert_eq!(summarize(&v),(30.5,57.));assert_eq!(summarize(&[3.]),(3.,3.));}
}
