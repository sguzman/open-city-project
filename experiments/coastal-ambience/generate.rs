//! Original isolated surf/wind diagnostic candidates. No recorded samples.
use std::{env,fs,path::Path};
const RATE:usize=48000;
fn noise(s:&mut u32)->f64{*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;(*s as f64/4294967295.0)*2.0-1.0}
fn circular_filter(input:&[f64],alpha:f64)->Vec<f64>{
 let mut y=0.;let mut out=vec![0.;input.len()];
 // Warm through the entire periodic sequence before recording its steady state.
 for _ in 0..2{for (i,&x) in input.iter().enumerate(){y+=alpha*(x-y);out[i]=y;}}
 out
}
fn envelope(n:usize,events:&[(f64,f64,f64)])->Vec<f64>{
 (0..n).map(|i|{let t=i as f64/n as f64;events.iter().map(|&(center,width,amp)|{let d=(t-center+0.5).rem_euclid(1.)-0.5;let q=d.abs()/width;if q<1.{amp*(1.-q*q).powi(2)}else{0.}}).sum::<f64>()}).collect()
}
fn layer(surf:bool)->Vec<i16>{
 let n=RATE*if surf{12}else{17};
 let mut seed=if surf{0x53a9d821}else{0x91c72bd5};
 let env=if surf{envelope(n,&[(0.12,0.16,0.86),(0.45,0.20,0.68),(0.79,0.19,1.0)])}else{envelope(n,&[(0.09,0.18,0.53),(0.41,0.24,0.77),(0.82,0.16,0.40)])};
 let common:Vec<_>=(0..n).map(|_|noise(&mut seed)).collect();
 let low=circular_filter(&common,if surf{0.025}else{0.004});
 let mid=circular_filter(&common,if surf{0.24}else{0.065});
 let mut stereo=vec![0.;n*2];
 for ch in 0..2{
  let independent:Vec<_>=(0..n).map(|_|noise(&mut seed)).collect();
  let side=circular_filter(&independent,if surf{0.19}else{0.035});
  for i in 0..n{
   let e=env[i];let x=if surf{(0.19+e)*(0.53*low[i]+0.33*mid[i]+0.19*side[i]+0.055*common[i])}else{(0.20+e)*(0.76*low[i]+0.27*mid[i]+0.24*side[i]+0.015*independent[i])};
   stereo[2*i+ch]=x;
  }
  let mean=(0..n).map(|i|stereo[2*i+ch]).sum::<f64>()/n as f64;
  for i in 0..n{stereo[2*i+ch]-=mean;}
 }
 // Common stereo peak normalization preserves relative channel levels.
 let peak=stereo.iter().map(|x|x.abs()).fold(0.,f64::max);
 stereo.iter().map(|x|(x/peak*9000.).round() as i16).collect()
}
fn wav(p:&[i16])->Vec<u8>{
 let size=(p.len()*2) as u32;let mut w=Vec::new();
 w.extend(b"RIFF");w.extend((36+size).to_le_bytes());w.extend(b"WAVEfmt ");w.extend(16u32.to_le_bytes());w.extend(1u16.to_le_bytes());w.extend(2u16.to_le_bytes());w.extend((RATE as u32).to_le_bytes());w.extend((RATE as u32*4).to_le_bytes());w.extend(4u16.to_le_bytes());w.extend(16u16.to_le_bytes());w.extend(b"data");w.extend(size.to_le_bytes());for x in p{w.extend(x.to_le_bytes())}w
}
fn main(){
 let arg=env::args_os().nth(1).expect("new output directory");let dir=Path::new(&arg);fs::create_dir(dir).expect("refuse existing output or invalid parent");
 for (name,surf) in [("surf",true),("wind",false)]{let p=layer(surf);fs::write(dir.join(format!("{name}.wav")),wav(&p)).unwrap();}
}
#[cfg(test)]mod tests{use super::*;#[test]fn lengths_and_repeat(){for (surf,seconds) in [(true,12),(false,17)]{let a=layer(surf);assert_eq!(a.len(),seconds*RATE*2);assert_eq!(a,layer(surf));assert_eq!(a.iter().map(|x|x.abs()).max(),Some(9000));}}}
