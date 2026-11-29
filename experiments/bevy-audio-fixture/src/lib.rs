//! Isolated Bevy audio fixture. No production game state or renderer.
use bevy::{asset::AssetPlugin,audio::{AudioPlugin,AudioSource,Decodable,Source,Volume},prelude::*,transform::TransformPlugin};

pub struct Fixture {app:App,bed:Entity,step:Entity,chirp:Entity,listener:Entity,phase:u32}
fn decoded(bytes:&[u8],channels:u16,frames:usize)->AudioSource{
    let asset=AudioSource{bytes:bytes.to_vec().into()};
    let d=asset.decoder();
    assert_eq!(d.channels().get(),channels);
    assert_eq!(d.sample_rate().get(),48000);
    let mut count=0;let mut peak=0.0f32;
    for s in d {assert!(s.is_finite());count+=1;peak=peak.max(s.abs());}
    assert_eq!(count,frames*channels as usize);
    assert!(peak>0.0&&peak<0.5);
    asset
}
impl Fixture {
    pub fn new(bed:&[u8],step:&[u8],chirp:&[u8])->Self{
        let clips=[decoded(bed,2,192000),decoded(step,1,12000),decoded(chirp,1,16800)];
        let mut app=App::new();
        app.add_plugins((MinimalPlugins,TransformPlugin,AssetPlugin::default(),AudioPlugin::default()));
        app.finish();app.cleanup();
        let [bed,step,chirp]=clips.map(|a|app.world_mut().resource_mut::<Assets<AudioSource>>().add(a));
        let bed=app.world_mut().spawn((AudioPlayer::new(bed),PlaybackSettings::LOOP.paused().with_volume(Volume::Linear(0.1)))).id();
        let step=app.world_mut().spawn((AudioPlayer::new(step),PlaybackSettings::ONCE.paused().with_volume(Volume::Linear(0.1)))).id();
        let chirp=app.world_mut().spawn((AudioPlayer::new(chirp),PlaybackSettings::ONCE.paused().with_spatial(true).with_volume(Volume::Linear(0.1)),Transform::from_xyz(2.0,0.0,0.0))).id();
        let listener=app.world_mut().spawn((SpatialListener::new(0.2),Transform::default())).id();
        Self{app,bed,step,chirp,listener,phase:0}
    }
    pub fn tick(&mut self)->u32{
        if self.phase==3{return 3}
        self.app.update();
        let w=self.app.world_mut();
        match self.phase {
            0=>{
                let Some(b)=w.get::<AudioSink>(self.bed) else{return 0};
                let Some(s)=w.get::<AudioSink>(self.step) else{return 0};
                let Some(c)=w.get::<SpatialAudioSink>(self.chirp) else{return 0};
                assert!(b.is_paused()&&s.is_paused()&&c.is_paused());
                assert!(!b.empty()&&!s.empty()&&!c.empty());
                self.phase=1;
            }
            1=>{
                for e in [self.bed,self.step]{
                    let mut s=w.get_mut::<AudioSink>(e).unwrap();
                    s.set_volume(Volume::Linear(0.125));
                    assert!((s.volume().to_linear()-0.125).abs()<1e-6);
                    s.play();assert!(!s.is_paused());
                }
                let mut c=w.get_mut::<SpatialAudioSink>(self.chirp).unwrap();
                c.set_volume(Volume::Linear(0.125));c.play();assert!(!c.is_paused());
                w.get_mut::<Transform>(self.listener).unwrap().translation.x=0.5;
                w.get_mut::<Transform>(self.chirp).unwrap().translation.x=-2.0;
                self.phase=2;
            }
            2=>{
                let b=w.get::<AudioSink>(self.bed).unwrap();
                let s=w.get::<AudioSink>(self.step).unwrap();
                let c=w.get::<SpatialAudioSink>(self.chirp).unwrap();
                if s.empty()&&c.empty()&&!b.empty()&&b.position().as_millis()>0{
                    b.stop();
                    self.phase=3;
                }
            }
            _=>unreachable!()
        }
        self.phase
    }
}
#[cfg(target_arch="wasm32")]
mod browser{
    use super::*;
    use std::cell::RefCell;
    use wasm_bindgen::prelude::*;
    thread_local!{static FIXTURE:RefCell<Option<Fixture>>=const{RefCell::new(None)};}
    #[wasm_bindgen]
    pub fn begin(bed:&[u8],step:&[u8],chirp:&[u8]){
        FIXTURE.with(|f|{assert!(f.borrow().is_none());*f.borrow_mut()=Some(Fixture::new(bed,step,chirp));});
    }
    #[wasm_bindgen]
    pub fn advance()->u32{
        FIXTURE.with(|f|f.borrow_mut().as_mut().expect("begin required").tick())
    }
    #[wasm_bindgen]
    pub fn finish(){FIXTURE.with(|f|{f.borrow_mut().take();});}
}
