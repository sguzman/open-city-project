//! Neutral orthographic inspection controls, not game controls.
use bevy::{camera::ScalingMode,prelude::*};
use crate::lab::{LabState,InspectionAsset};
#[cfg(not(target_arch="wasm32"))]
use bevy::render::view::screenshot::{Screenshot,ScreenshotCaptured};

#[derive(Component)]pub struct InspectionCamera;
#[derive(Component)]pub struct InspectionLabel;
#[derive(Component)]pub struct SmokeDisplay;
#[derive(Component)]pub(crate) struct InspectionDisplay(usize,bool);
#[derive(Clone,Copy,Debug,PartialEq,Eq)]enum View{Front,Rear,Right,Left,Top,Orbit}
const VIEWS:[View;6]=[View::Front,View::Rear,View::Right,View::Left,View::Top,View::Orbit];
impl View{
 fn name(self)->&'static str{match self{Self::Front=>"Front",Self::Rear=>"Rear",Self::Right=>"Right",Self::Left=>"Left",Self::Top=>"Top",Self::Orbit=>"Orbit"}}
 fn basis(self,yaw:f32)->(Vec3,Vec3){match self{
 Self::Front=>(Vec3::NEG_Z,Vec3::Y),Self::Rear=>(Vec3::Z,Vec3::Y),Self::Right=>(Vec3::X,Vec3::Y),Self::Left=>(Vec3::NEG_X,Vec3::Y),Self::Top=>(Vec3::Y,Vec3::NEG_Z),
 Self::Orbit=>(Vec3::new(yaw.sin(),0.6,-yaw.cos()).normalize(),Vec3::Y)
 }}
}
#[derive(Resource)]pub struct InspectionState{ready:bool,checked:usize,asset:usize,view:View,yaw:f32,last_report:Option<(usize,View)>,capture:CaptureState,overlay:u8,measurement:crate::measurement::Measurement}
impl Default for InspectionState{fn default()->Self{Self{ready:false,checked:0,asset:0,view:View::Orbit,yaw:0.65,last_report:None,capture:CaptureState::new(),overlay:0,measurement:default()}}}
impl InspectionState{pub(crate) fn overlay_selection(&self)->(usize,u8){(self.asset,self.overlay)}pub fn complete(&self)->bool{self.checked==36&&self.measurement.complete()&&self.capture.complete()}}
struct CaptureState{
 #[cfg(not(target_arch="wasm32"))] directory:Option<std::path::PathBuf>,
 index:usize,
 #[cfg(not(target_arch="wasm32"))] settle:usize,
 #[cfg(not(target_arch="wasm32"))] pending:bool,
 #[cfg(not(target_arch="wasm32"))] retries:usize,
}
impl CaptureState{
 fn new()->Self{
 #[cfg(not(target_arch="wasm32"))]
 let directory=std::env::var_os("OCP_CAPTURE_DIR").map(|p|{
 let p=std::path::PathBuf::from(p);assert!(p.is_dir()&&std::fs::read_dir(&p).expect("capture directory").next().is_none(),"OCP_CAPTURE_FAILED require existing empty directory");p
 });
 Self{#[cfg(not(target_arch="wasm32"))]directory,index:0,#[cfg(not(target_arch="wasm32"))]settle:0,#[cfg(not(target_arch="wasm32"))]pending:false,#[cfg(not(target_arch="wasm32"))]retries:0}
 }
 fn enabled(&self)->bool{
 #[cfg(not(target_arch="wasm32"))]{self.directory.is_some()}
 #[cfg(target_arch="wasm32")]{false}
 }
 fn complete(&self)->bool{!self.enabled()||self.index==42}
}

fn reference(a:&InspectionAsset,view:View,yaw:f32)->Vec3{
 let(dir,up)=view.basis(yaw);let right=up.cross(dir).normalize();
 let half=(a.max-a.min)*0.5;let support=right.abs().dot(half)+0.5*right.abs().element_sum()+0.35;
 let center=(a.min+a.max)*0.5;
 Vec3::new(center.x,0.5,center.z)+right*support
}
fn envelope(a:&InspectionAsset,view:View,yaw:f32)->(Vec3,Vec3){
 let c=reference(a,view,yaw);
 let lo=a.min-Vec3::new(0.3,0.1,0.3);let hi=a.max+Vec3::new(0.3,0.,0.3);
 (lo.min(c-Vec3::splat(0.5)),hi.max(c+Vec3::splat(0.5)))
}
fn corners(lo:Vec3,hi:Vec3)->[Vec3;8]{std::array::from_fn(|i|Vec3::new(if i&1==0{lo.x}else{hi.x},if i&2==0{lo.y}else{hi.y},if i&4==0{lo.z}else{hi.z}))}
fn fit(lo:Vec3,hi:Vec3,view:View,yaw:f32,aspect:f32)->Option<(Transform,f32)>{
 if !lo.is_finite()||!hi.is_finite()||!lo.cmple(hi).all()||!aspect.is_finite()||aspect<=0.||!yaw.is_finite(){return None;}
 let center=(lo+hi)*0.5;let radius=(hi-lo).length()*0.5;
 if radius<=0.{return None;}
 let(dir,up)=view.basis(yaw);
 let t=Transform::from_translation(center+dir*(radius*3.+2.)).looking_at(center,up);
 let x=t.rotation*Vec3::X;let y=t.rotation*Vec3::Y;
 let(mut w,mut h)=(0f32,0f32);
 for c in corners(lo,hi){let d=c-center;w=w.max(d.dot(x).abs());h=h.max(d.dot(y).abs());}
 let height=(2.4*h.max(w/aspect)).max(0.2);
 if !height.is_finite(){return None;}Some((t,height))
}
fn verify_fit(t:&Transform,height:f32,lo:Vec3,hi:Vec3,aspect:f32)->bool{
 let inv=t.rotation.inverse();
 corners(lo,hi).iter().all(|p|{let v=inv*(*p-t.translation);v.is_finite()&&v.x.abs()<=height*aspect/2.4+1e-4&&v.y.abs()<=height/2.4+1e-4&&v.z< -0.01&&v.z> -999.})
}
pub fn setup(mut commands:Commands){
 commands.insert_resource(GlobalAmbientLight{color:Color::WHITE,brightness:400.,..default()});
 commands.spawn((DirectionalLight{illuminance:12000.,..default()},Transform::from_xyz(-10.,15.,-10.).looking_at(Vec3::ZERO,Vec3::Y)));
 commands.spawn((DirectionalLight{illuminance:8500.,..default()},Transform::from_xyz(10.,10.,10.).looking_at(Vec3::ZERO,Vec3::Y)));
 commands.spawn((InspectionLabel,Text::new("Asset laboratory - verifying archived imports..."),TextColor(Color::WHITE),Node{position_type:PositionType::Absolute,left:px(12),top:px(12),padding:UiRect::all(px(10)),..default()},BackgroundColor(Color::srgba(0.04,0.06,0.08,0.9))));
}
pub fn drive(
 mut commands:Commands,lab:Res<LabState>,mut state:ResMut<InspectionState>,interfaces:Res<crate::interfaces::InterfaceState>,human:Res<crate::human::HumanState>,
 keys:Res<ButtonInput<KeyCode>>,windows:Query<&Window>,time:Res<Time<Real>>,
 mut camera:Query<(&mut Transform,&mut Projection),With<InspectionCamera>>,
 mut label:Query<&mut Text,With<InspectionLabel>>,
 mut meshes:ResMut<Assets<Mesh>>,mut materials:ResMut<Assets<StandardMaterial>>,
 mut displays:Query<(&InspectionDisplay,&mut Visibility,&mut Transform),(Without<SmokeDisplay>,Without<InspectionCamera>)>,
 mut smoke:Query<&mut Visibility,With<SmokeDisplay>>,
 mut roots:Query<(&Name,&mut Visibility),(Without<InspectionDisplay>,Without<SmokeDisplay>)>,
){
 if !lab.complete()||!interfaces.ready||!human.ready{return;}
 let human_asset=crate::human::inspection(&human);
 let Ok(window)=windows.single() else{return;};
 // Reserve a fixed label band (or at least one fifth on small windows).
 let band=(150./window.height()).max(0.20).min(0.55);
 let aspect=window.width()/(window.height()*(1.-band));
 if !aspect.is_finite()||aspect<=0.{return;}
 let Ok((mut transform,mut projection))=camera.single_mut() else{return;};
 let Ok(mut text)=label.single_mut() else{return;};
 if !state.ready{
 let floor=materials.add(Color::srgb(0.36,0.39,0.40));let reference_mat=materials.add(Color::srgb(0.72,0.73,0.70));
 let cube=meshes.add(Cuboid::new(1.,1.,1.));
 for(i,a)in lab.inspection.iter().chain(std::iter::once(&human_asset)).enumerate(){
 let(lo,hi)=(a.min,a.max);let d=hi-lo;let c=(lo+hi)*0.5;
 commands.spawn((InspectionDisplay(i,false),Name::new(format!("inspection/{}/stand",a.name)),Mesh3d(meshes.add(Cuboid::new(d.x+0.6,0.08,d.z+0.6))),MeshMaterial3d(floor.clone()),Transform::from_xyz(c.x,lo.y-0.06,c.z)));
 commands.spawn((InspectionDisplay(i,true),Name::new(format!("inspection/{}/1m-cube",a.name)),Mesh3d(cube.clone()),MeshMaterial3d(reference_mat.clone()),Transform::from_translation(reference(a,View::Orbit,0.65))));
 }
 state.ready=true;
 }
 // Automatic technical preset sweep on both targets; returns to default
 // after verifying all 30 settings, without requiring interactive input.
 let automated=state.checked<36;
 let measuring=!automated&&!state.measurement.complete();
 if automated{state.asset=state.checked/6;state.view=VIEWS[state.checked%6];state.yaw=0.65;}else if measuring{
 let (asset,overlay)=state.measurement.selection();state.asset=asset;state.overlay=overlay;state.view=View::Orbit;state.yaw=0.65;
 }else if !state.capture.complete(){
 let i=state.capture.index;
 if i<30{state.asset=i/6;state.view=VIEWS[i%6];state.overlay=0;}else if i<40{state.asset=(i-30)/2;state.view=View::Orbit;state.overlay=1+((i-30)%2) as u8;}else{state.asset=5;state.view=if i==40{View::Front}else{View::Orbit};state.overlay=0;}
 state.yaw=0.65;
 }else{
 for(i,k)in [KeyCode::Digit1,KeyCode::Digit2,KeyCode::Digit3,KeyCode::Digit4,KeyCode::Digit5].into_iter().enumerate(){if keys.just_pressed(k){state.asset=i;}}
 if keys.just_pressed(KeyCode::KeyH){state.asset=5;state.overlay=0;}
 for(k,v)in [(KeyCode::KeyF,View::Front),(KeyCode::KeyB,View::Rear),(KeyCode::KeyR,View::Right),(KeyCode::KeyL,View::Left),(KeyCode::KeyT,View::Top),(KeyCode::KeyO,View::Orbit)]{if keys.just_pressed(k){state.view=v;}}
 if keys.just_pressed(KeyCode::ArrowLeft){state.view=View::Orbit;state.yaw-=std::f32::consts::PI/12.;}
 if keys.just_pressed(KeyCode::ArrowRight){state.view=View::Orbit;state.yaw+=std::f32::consts::PI/12.;}
 if keys.just_pressed(KeyCode::KeyI){state.overlay=(state.overlay+1)%3;}
 for(k,m)in [(KeyCode::Digit6,0),(KeyCode::Digit7,1),(KeyCode::Digit8,2)]{if keys.just_pressed(k){state.overlay=m;}}
 state.yaw=state.yaw.rem_euclid(std::f32::consts::TAU);
 }
 if state.asset==5{state.overlay=0;}
 let a=if state.asset==5{&human_asset}else{&lab.inspection[state.asset]};let(mut lo,mut hi)=envelope(a,state.view,state.yaw);
 if state.overlay!=0{let (l,h)=interfaces.bounds[state.asset];lo=lo.min(l);hi=hi.max(h);}
 let(t,height)=fit(lo,hi,state.view,state.yaw,aspect).expect("OCP_INSPECTION_FAILED fit");
 assert!(verify_fit(&t,height,lo,hi,aspect),"OCP_INSPECTION_FAILED framing");
 let full_height=height/(1.-band);
 *transform=t;
 let up=transform.rotation*Vec3::Y;transform.translation+=up*(full_height*band*0.5);
 *projection=Projection::from(OrthographicProjection{scaling_mode:ScalingMode::FixedVertical{viewport_height:full_height},..OrthographicProjection::default_3d()});
 // Confirm projected bounds lie in the reserved image area, not the label band.
 let inv=transform.rotation.inverse();
 for p in corners(lo,hi){let v=inv*(p-transform.translation);assert!(v.x.abs()<=full_height*window.width()/window.height()/2.+1e-4&&v.y>=-full_height/2.-1e-4&&v.y<=full_height*(0.5-band)+1e-4,"OCP_INSPECTION_FAILED label band");}
 for (display,mut visibility,mut transform) in &mut displays{*visibility=if display.0==state.asset{Visibility::Inherited}else{Visibility::Hidden};if display.0==state.asset&&display.1{transform.translation=reference(a,state.view,state.yaw);}}
 for (name,mut visibility) in &mut roots{
 if let Some(n)=name.as_str().strip_prefix("lab/"){*visibility=if n==a.name&&state.overlay!=2{Visibility::Inherited}else{Visibility::Hidden};}
 }
 for mut visibility in &mut smoke{*visibility=Visibility::Hidden;}
 let size=a.max-a.min;
 if state.asset==5{
 **text=format!("ASSET LAB / P-HUMAN-01 - HUMAN SCALE PLACEHOLDER\n1.75 m height | 0.25 m radius | collision disabled\nYellow: eye height 1.62 m | cyan: facing | {}\n1 m cube | no rig or behavior\n1-5 asset | H human | F/B/R/L/T/O view | arrows rotate",state.view.name());
 }else{
 **text=format!("ASSET LAB / {} - {}\n{} | seed 42 | {} triangles\n{:.2} x {:.2} x {:.2} m (X/Y/Z) | {}\n1 m cube | I or 6/7/8: {}\n1-5 asset | H human | F/B/R/L/T/O view | arrows rotate",a.id,a.name,a.variant,a.triangles,size.x,size.y,size.z,state.view.name(),["off","overlay (cyan collision, orange clearance)","only (RGB axes, yellow points, pink spin)"][state.overlay as usize]);
 }
 if !automated&&state.last_report!=Some((state.asset,state.view)){
 info!("OCP_INSPECTION_SELECTED asset={} view={}",a.name,state.view.name());state.last_report=Some((state.asset,state.view));
 }
 #[cfg(not(target_arch="wasm32"))]
 if !automated&&!measuring&&!state.capture.complete(){
 let directory=state.capture.directory.as_ref().unwrap().clone();
 let suffix=if state.overlay==0{state.view.name().to_ascii_lowercase()}else{["","overlay","isolated"][state.overlay as usize].to_string()};
 let path=directory.join(format!("{}-{}.png",a.name,suffix));
 if state.capture.pending{
 if path.is_file()&&path.metadata().expect("capture metadata").len()>100{
 info!("OCP_CAPTURE_SAVED asset={} view={}",a.name,state.view.name());
 state.capture.pending=false;state.capture.settle=0;state.capture.retries=0;state.capture.index+=1;
 if state.capture.index==30{info!("OCP_CAPTURE_NORMAL_COMPLETE images=30");}
 if state.capture.index==40{info!("OCP_CAPTURE_STATIC_COMPLETE images=40");}
 if state.capture.index==42{info!("OCP_CAPTURE_COMPLETE images=42");state.asset=0;state.view=View::Orbit;state.overlay=0;}
 }
 }else if state.capture.settle<12{state.capture.settle+=1;}else{
 assert!(!path.exists(),"OCP_CAPTURE_FAILED duplicate path");
 commands.spawn(Screenshot::primary_window()).observe(move |captured:On<ScreenshotCaptured>,mut s:ResMut<InspectionState>|{
 let img=captured.image.clone().try_into_dynamic().expect("OCP_CAPTURE_FAILED image format").to_rgb8();
 let (w,h)=img.dimensions();let mut colors=std::collections::BTreeSet::new();let mut lower=std::collections::BTreeSet::new();
 for y in 0..h{for x in (0..w).step_by(2){let pixel=img.get_pixel(x,y).0;colors.insert(pixel);if (y as f64)>=h as f64*0.45{lower.insert(pixel);}}}
 if colors.len()<16||lower.len()<8{
 s.capture.retries+=1;
 assert!(s.capture.retries<=3,"OCP_CAPTURE_FAILED persistent blank/trivial frame: {}",path.display());
 warn!("OCP_CAPTURE_RETRY file={} colors={} lower={} attempt={}",path.display(),colors.len(),lower.len(),s.capture.retries);
 s.capture.pending=false;s.capture.settle=0;
 }else{
 img.save(&path).expect("OCP_CAPTURE_FAILED PNG write");
 }
 });state.capture.pending=true;
 }
 }
 if measuring{
 state.measurement.record(time.delta_secs_f64(),window);
 if state.measurement.complete(){state.asset=0;state.overlay=0;state.view=View::Orbit;state.yaw=0.65;}
 }
 if automated{
 info!("OCP_INSPECTION_VIEW_VERIFIED asset={} view={} height_m={:.4}",a.name,state.view.name(),full_height);
 state.checked+=1;
 if state.checked==30{info!("OCP_INSPECTION_PRESETS_VERIFIED assets=5 views=30");}
 if state.checked==36{state.asset=0;state.view=View::Orbit;state.yaw=0.65;info!("OCP_HUMAN_INSPECTION_PRESETS_VERIFIED views=6");}
 }
}
#[cfg(test)]mod tests{
 use super::*;
 #[test]fn all_views_and_aspects(){let lo=Vec3::new(-3.,-0.12,-8.);let hi=Vec3::new(3.,20.,2.);for aspect in [0.5,1.,1.777,3.]{for v in VIEWS{let(t,h)=fit(lo,hi,v,0.65,aspect).unwrap();assert!(verify_fit(&t,h,lo,hi,aspect));}}}
 #[test]fn invalid(){assert!(fit(Vec3::ONE,Vec3::ZERO,View::Top,0.,1.).is_none());assert!(fit(Vec3::ZERO,Vec3::ONE,View::Orbit,0.,0.).is_none());assert!(fit(Vec3::ZERO,Vec3::ONE,View::Orbit,f32::NAN,1.).is_none());}
}
