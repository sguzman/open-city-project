use ocp_bevy_audio_fixture::Fixture;
use std::{fs,path::Path,time::{Duration,Instant}};
fn main(){
    let dir=std::env::args_os().nth(1).expect("fixture directory");
    let dir=Path::new(&dir);
    let clips=["bed.wav","step.wav","chirp.wav"].map(|n|fs::read(dir.join(n)).unwrap());
    let mut f=Fixture::new(&clips[0],&clips[1],&clips[2]);
    let start=Instant::now();let mut last=0;
    while start.elapsed()<Duration::from_secs(15){
        let p=f.tick();
        if p!=last{println!("OCP_BEVY_AUDIO_PHASE={p}");last=p;}
        if p==3{println!("OCP_BEVY_AUDIO_NATIVE_VERIFIED virtual_device=true");return}
        std::thread::sleep(Duration::from_millis(10));
    }
    panic!("audio sink lifecycle timeout phase={last}");
}
