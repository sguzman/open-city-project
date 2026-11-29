//! Original integer-only synthetic diagnostics, not production sound assets.
use std::{env,fs,path::Path};
const RATE:usize=48_000;
const SEED:u32=0x4f435031;
fn noise(s:&mut u32)->i32{*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;((*s>>16) as i32)-32768}
fn tri(phase:u32)->i32{let x=(phase>>16) as i32;if x<32768{2*x-32768}else{98303-2*x}}
fn bed()->Vec<i16>{
    // Circular interpolation through deterministic noise knots; identical wrap slope interval.
    let mut s=SEED;
    let knots:Vec<i32>=(0..1024).map(|_|noise(&mut s)/4).collect();
    let n=4*RATE;
    let mut v=Vec::with_capacity(n*2);
    for i in 0..n{
        for shift in [0,73]{
            let j=(i*1024)/n;
            let rem=(i*1024)%n;
            let a=knots[(j+shift)%1024] as i64;
            let b=knots[(j+shift+1)%1024] as i64;
            let x=(a*(n-rem) as i64+b*rem as i64)/n as i64;
            let swell=16000+tri(((i as u64*4294967296/n as u64) as u32).wrapping_mul(2))/4;
            v.push((x*swell as i64/32768) as i16);
        }
    }v
}
fn shot(chirp:bool)->Vec<i16>{
    let n=if chirp{RATE*350/1000}else{RATE/4};
    let mut s=SEED^0x1234;
    let mut phase=0u32;
    (0..n).map(|i|{
        let attack=(RATE/100).min(i);
        let remain=n-1-i;
        let envelope=attack as i64*remain as i64*32768/((RATE/100)*(n-1)) as i64;
        let x=if chirp{
            let hz=850+(i*1100/n);
            phase=phase.wrapping_add(((hz as u64)<<32).div_euclid(RATE as u64) as u32);
            tri(phase)/5
        }else{noise(&mut s)/4};
        (x as i64*envelope/32768) as i16
    }).collect()
}
fn wav(ch:u16,pcm:&[i16])->Vec<u8>{
    assert!(ch==1||ch==2);assert_eq!(pcm.len()%ch as usize,0);
    let size=(pcm.len()*2) as u32;
    let mut w=Vec::with_capacity(44+size as usize);
    w.extend(b"RIFF");w.extend((36+size).to_le_bytes());w.extend(b"WAVEfmt ");
    w.extend(16u32.to_le_bytes());w.extend(1u16.to_le_bytes());w.extend(ch.to_le_bytes());
    w.extend((RATE as u32).to_le_bytes());w.extend((RATE as u32*ch as u32*2).to_le_bytes());
    w.extend((ch*2).to_le_bytes());w.extend(16u16.to_le_bytes());w.extend(b"data");w.extend(size.to_le_bytes());
    for x in pcm{w.extend(x.to_le_bytes())}w
}
fn validate(w:&[u8],channels:u16,frames:usize,looped:bool)->Result<(i32,i32),String>{
    let bad=||"invalid canonical PCM16 WAV".to_string();
    if w.len()<44{return Err(bad())}
    let u16at=|i|u16::from_le_bytes(w[i..i+2].try_into().unwrap());
    let u32at=|i|u32::from_le_bytes(w[i..i+4].try_into().unwrap());
    if &w[..4]!=b"RIFF"||&w[8..16]!=b"WAVEfmt "||&w[36..40]!=b"data"
        ||u32at(4) as usize!=w.len()-8||u32at(16)!=16||u16at(20)!=1
        ||u16at(22)!=channels||u32at(24)!=RATE as u32||u32at(28)!=RATE as u32*channels as u32*2
        ||u16at(32)!=channels*2||u16at(34)!=16||u32at(40) as usize!=frames*channels as usize*2
        ||w.len()!=44+frames*channels as usize*2{return Err(bad())}
    let pcm:Vec<i32>=w[44..].chunks_exact(2).map(|x|i16::from_le_bytes([x[0],x[1]]) as i32).collect();
    let peak=pcm.iter().map(|x|x.abs()).max().ok_or_else(bad)?;
    if !(100..=12000).contains(&peak){return Err("invalid peak".into())}
    let ch=channels as usize;
    let seam=(0..ch).map(|i|(pcm[i]-pcm[pcm.len()-ch+i]).abs()).max().unwrap();
    if looped {if seam>128{return Err("loop seam".into())}}
    else if (0..ch).any(|i|pcm[i]!=0||pcm[pcm.len()-ch+i]!=0){return Err("one-shot endpoints".into())}
    if ch==2&&!pcm.chunks_exact(2).any(|x|x[0]!=x[1]){return Err("identical stereo channels".into())}
    Ok((peak,seam))
}
fn main(){
    let dir=env::args_os().nth(1).expect("output directory");let dir=Path::new(&dir);
    fs::create_dir_all(dir).unwrap();
    let clips=[("bed.wav",2,4*RATE,true,bed()),("step.wav",1,RATE/4,false,shot(false)),("chirp.wav",1,RATE*350/1000,false,shot(true))];
    for (name,ch,frames,looped,pcm) in clips {
        let bytes=wav(ch,&pcm);
        let (peak,seam)=validate(&bytes,ch,frames,looped).unwrap();
        fs::write(dir.join(name),&bytes).unwrap();
        println!("OCP_AUDIO_PCM name={name} channels={ch} rate={RATE} frames={frames} bytes={} peak={peak} seam={seam} seed={SEED}",bytes.len());
    }
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn deterministic(){assert_eq!(bed(),bed());assert_eq!(shot(false),shot(false));assert_eq!(shot(true),shot(true))}
 #[test]fn valid(){assert!(validate(&wav(2,&bed()),2,4*RATE,true).is_ok());assert!(validate(&wav(1,&shot(false)),1,RATE/4,false).is_ok());assert!(validate(&wav(1,&shot(true)),1,RATE*350/1000,false).is_ok())}
 #[test]fn malformed(){let mut b=wav(1,&shot(false));b[24]=0;assert!(validate(&b,1,RATE/4,false).is_err());b.pop();assert!(validate(&b,1,RATE/4,false).is_err())}
 #[test]fn reject_silence_clipping_and_seam(){assert!(validate(&wav(1,&vec![0;RATE/4]),1,RATE/4,false).is_err());let mut a=shot(false);a[10]=i16::MAX;assert!(validate(&wav(1,&a),1,RATE/4,false).is_err());let mut b=bed();b[0]=12000;assert!(validate(&wav(2,&b),2,4*RATE,true).is_err())}
}
