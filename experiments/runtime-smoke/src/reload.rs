//! T04 fixture integration: verified data drives a visible mesh's transform and material.
use bevy::{asset::{io::Reader, AssetLoader, LoadContext}, prelude::*, reflect::TypePath};
#[path = "../../data-reload/src/scene.rs"]
#[allow(dead_code)]
mod scene;

#[derive(Asset, TypePath)]
pub struct FixtureData(pub Result<scene::SceneData, &'static str>);
#[derive(Default, TypePath)]
pub struct FixtureLoader;
impl AssetLoader for FixtureLoader {
    type Asset = FixtureData;
    type Settings = ();
    type Error = std::io::Error;
    async fn load(&self, reader: &mut dyn Reader, _: &(), _: &mut LoadContext<'_>) -> Result<Self::Asset, Self::Error> {
        let mut bytes=Vec::new();
        reader.read_to_end(&mut bytes).await?;
        let parsed=std::str::from_utf8(&bytes).map_err(|_|"invalid UTF-8").and_then(scene::parse);
        Ok(FixtureData(parsed))
    }
    fn extensions(&self)->&[&str] { &["ocp"] }
}
#[derive(Component)]
pub struct ReloadCube;
#[derive(Resource, Default)]
pub struct ReloadState {
    phase: u8,
    requested_at: f64,
    handle: Option<Handle<FixtureData>>,
    last: Option<scene::SceneData>,
}
impl ReloadState {
    pub fn complete(&self)->bool {self.phase==3}
}

pub fn drive_reload(
    mut state: ResMut<ReloadState>,
    server: Res<AssetServer>,
    assets: Res<Assets<FixtureData>>,
    mut cube: Query<(&mut Transform, &MeshMaterial3d<StandardMaterial>), With<ReloadCube>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
    auto_exit: Res<super::AutoExit>,
    time: Res<Time<Real>>,
) {
    if state.complete(){return;}
    // Native automated smoke edits a generated live file. Interactive native
    // runs and browser use explicit fetches of separate immutable fixtures.
    let native_live=cfg!(not(target_arch="wasm32")) && auto_exit.0;
    if state.handle.is_none(){
        state.requested_at=time.elapsed_secs_f64();
        state.handle=Some(server.load("reload-initial.ocp"));
        return;
    }
    let Some(data)=assets.get(state.handle.as_ref().unwrap()) else {return;};
    let expected = match state.phase {
        0 => Some(scene::SceneData{x_mm:0,color:[64,128,192]}),
        1 => Some(scene::SceneData{x_mm:1500,color:[192,64,32]}),
        _ => None,
    };
    match (expected,&data.0) {
        (Some(want),Ok(got)) if want==*got=>{
            let Ok((mut transform,material_handle))=cube.single_mut() else {return;};
            let Some(mut material)=materials.get_mut(material_handle) else {return;};
            transform.translation.x=got.x_mm as f32/1000.0;
            material.base_color=Color::srgb_u8(got.color[0],got.color[1],got.color[2]);
            state.last=Some(*got);
            info!("OCP_RELOAD_APPLIED phase={} x_mm={}",state.phase,got.x_mm);
            info!("OCP_T09_DATA_RELOAD phase={} elapsed_ms={:.6} native_live={}",state.phase,(time.elapsed_secs_f64()-state.requested_at)*1000.,native_live);
            state.phase+=1;
            state.requested_at=time.elapsed_secs_f64();
            let next=if state.phase==1 {"reload-updated.ocp"} else {"reload-invalid.ocp"};
            #[cfg(not(target_arch="wasm32"))]
            if native_live {
                let root=std::env::var("BEVY_ASSET_ROOT").expect("native smoke asset root");
                let dir=std::path::Path::new(&root).join("assets");
                std::fs::copy(dir.join(next),dir.join("reload-initial.ocp")).expect("edit generated fixture");
                server.reload("reload-initial.ocp");
                return;
            }
            let _=native_live;
            state.handle=Some(server.load(next));
        }
        (None,Err(reason)) if *reason=="x_mm out of bounds"=>{
            let Ok((transform,material_handle))=cube.single_mut() else {return;};
            let Some(material)=materials.get(material_handle) else {return;};
            if state.last==Some(scene::SceneData{x_mm:1500,color:[192,64,32]})
                && (transform.translation.x-1.5).abs()<1e-5
                && material.base_color==Color::srgb_u8(192,64,32) {
                info!("OCP_T09_DATA_RELOAD phase=2 elapsed_ms={:.6} native_live={}",(time.elapsed_secs_f64()-state.requested_at)*1000.,native_live);
                state.phase=3;
                info!("OCP_RELOAD_INVALID_RETAINED");
            }
        }
        _=>{} // Await the newly loaded asset; timeout handled by CI.
    }
}
