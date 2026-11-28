//! Exact archived v1 import assertions, shared by native and WASM.
use bevy::{asset::{io::Reader, AssetLoader, LoadContext, LoadState}, gltf::{Gltf,GltfMesh,GltfNode}, mesh::VertexAttributeValues, prelude::*, reflect::TypePath};
use std::collections::{BTreeMap,BTreeSet};

const ASSETS:[(&str,&str,&str,usize,usize,usize,usize);5]=[
 ("sidewalk","A09.road.04","87fc42a4ff7e184c606131ddfcc072f8721317c673c824c541cfbb659dc404b1",1,2,48,36),
 ("bench","A09.furniture.02","69f6c38230869553057b2d8501688574f624a3a28113977e10bfad5bb0d0b46d",18,18,432,216),
 ("storefront","A08.commercial.01","9ba66a11af879a9d0067f2cddbc02dc20a03c31a913ce9cb75268a1ea661b980",32,40,864,432),
 ("sedan","A02.car.01","1fe125e55633f7b1e508e14f90c13abf5385bef9b06c5bd66b96231bdc983c44",9,10,13788,4596),
 ("palm","A06.palm.01","ef82321717b226175be4464597b671fa40ed5054727b9fc5dd631570133bf1cf",65,65,57408,19136),
];
pub(crate) fn placement(i:usize)->Vec3{Vec3::new(12.+i as f32*12.,0.,0.)}
#[derive(Clone,Debug)]
struct Primitive{node:String, index:usize, vertices:usize, indices:usize, material:String,min:Vec3,max:Vec3}
#[derive(Clone,Debug)]
struct Expected{variant:String,nodes:usize,primitives:Vec<Primitive>}
fn num(s:&str)->Result<usize,&'static str>{s.parse().map_err(|_|"bad count")}
fn v3(s:&[&str])->Result<Vec3,&'static str>{
 let v=Vec3::new(s[0].parse().map_err(|_|"bad coordinate")?,s[1].parse().map_err(|_|"bad coordinate")?,s[2].parse().map_err(|_|"bad coordinate")?);
 if !v.is_finite(){return Err("nonfinite bounds");}Ok(v)
}
fn parse(s:&str)->Result<Vec<Expected>,&'static str>{
 let mut lines=s.lines();if lines.next()!=Some("OCP-LAB-IMPORT-V1"){return Err("bad lab header");}
 let mut result=Vec::new();let mut current:Option<usize>=None;
 for line in lines{
 let a:Vec<_>=line.split('\t').collect();
 match a.first().copied(){
 Some("asset") if a.len()==9=>{
 let i=result.len();let want=ASSETS.get(i).ok_or("extra asset")?;
 if a[1]!=want.0||a[2]!=want.1||a[3].is_empty()||a[4]!=want.2||num(a[5])?!=want.3||num(a[6])?!=want.4||num(a[7])?!=want.5||num(a[8])?!=want.6{return Err("asset identity/count mismatch");}
 result.push(Expected{variant:a[3].into(),nodes:want.3,primitives:Vec::new()});current=Some(i);
 }
 Some("primitive") if a.len()==13=>{
 let i=current.ok_or("primitive without asset")?;if a[1]!=ASSETS[i].0||a[2].is_empty()||a[6].is_empty(){return Err("bad primitive identity");}
 let (vertices,indices)=(num(a[4])?,num(a[5])?);let min=v3(&a[7..10])?;let max=v3(&a[10..13])?;
 if vertices==0||indices==0||indices%3!=0||!min.cmple(max).all(){return Err("bad primitive range");}
 result[i].primitives.push(Primitive{node:a[2].into(),index:num(a[3])?,vertices,indices,material:a[6].into(),min,max});
 }
 _=>return Err("unknown lab row")
 }
 }
 if result.len()!=5{return Err("missing asset");}
 for(i,a)in result.iter().enumerate(){
 let mut names=BTreeMap::<&str,BTreeSet<usize>>::new();for p in &a.primitives{if !names.entry(&p.node).or_default().insert(p.index){return Err("duplicate primitive");}}
 if names.len()!=a.nodes||a.primitives.len()!=ASSETS[i].4||names.values().any(|s|s.iter().copied().ne(0..s.len()))||a.primitives.iter().map(|p|p.indices/3).sum::<usize>()!=ASSETS[i].6||a.primitives.iter().map(|p|p.vertices).sum::<usize>()!=ASSETS[i].5+if i==0{48}else{0}{return Err("primitive totals");}
 }
 Ok(result)
}
#[derive(Asset,TypePath)]
pub struct LabData(Result<Vec<Expected>,&'static str>);
#[derive(Default,TypePath)]
pub struct LabLoader;
impl AssetLoader for LabLoader{
 type Asset=LabData;type Settings=();type Error=std::io::Error;
 async fn load(&self,reader:&mut dyn Reader,_:&(),_:&mut LoadContext<'_>)->Result<Self::Asset,Self::Error>{
 let mut b=Vec::new();reader.read_to_end(&mut b).await?;Ok(LabData(std::str::from_utf8(&b).map_err(|_|"invalid UTF8").and_then(parse)))
 }
 fn extensions(&self)->&[&str]{&["ocplab"]}
}
#[derive(Resource,Default)]
pub struct LabState{inventory:Option<Handle<LabData>>,handles:Vec<Handle<Gltf>>,done:bool,start:f64,pub(crate) inspection:Vec<InspectionAsset>}
impl LabState{pub fn complete(&self)->bool{self.done}}
#[derive(Clone,Debug)]
pub(crate) struct InspectionAsset{pub name:&'static str,pub id:&'static str,pub variant:String,pub triangles:usize,pub min:Vec3,pub max:Vec3}

pub fn setup(mut commands:Commands,server:Res<AssetServer>,mut state:ResMut<LabState>,time:Res<Time<Real>>){
 state.start=time.elapsed_secs_f64();state.inventory=Some(server.load("lab/expected.ocplab"));
 for (i,a) in ASSETS.iter().enumerate(){let path=format!("lab/{0}/{0}.glb",a.0);
 state.handles.push(server.load(path.clone()));commands.spawn((Name::new(format!("lab/{}",a.0)),Visibility::Inherited,WorldAssetRoot(server.load(GltfAssetLabel::Scene(0).from_asset(path))),Transform::from_translation(placement(i)).with_rotation(Quat::from_rotation_y(std::f32::consts::PI))));}
 info!("OCP_LAB_IMPORT_REQUESTED=5");
}
fn near(a:Vec3,b:Vec3)->bool{a.is_finite()&&b.is_finite()&&a.distance(b)<1e-4}
fn bounds(pos:&[[f32;3]])->Option<(Vec3,Vec3)>{
 let mut lo=Vec3::splat(f32::INFINITY);let mut hi=Vec3::splat(f32::NEG_INFINITY);
 if pos.is_empty(){return None;}for p in pos{let v=Vec3::from_array(*p);if !v.is_finite(){return None;}lo=lo.min(v);hi=hi.max(v);}Some((lo,hi))
}
pub fn verify(
 mut state:ResMut<LabState>,server:Res<AssetServer>,time:Res<Time<Real>>,data:Res<Assets<LabData>>,
 gltfs:Res<Assets<Gltf>>,nodes:Res<Assets<GltfNode>>,gltf_meshes:Res<Assets<GltfMesh>>,
 meshes:Res<Assets<Mesh>>,materials:Res<Assets<StandardMaterial>>,
 instances:Query<(&Mesh3d,&MeshMaterial3d<StandardMaterial>,&GlobalTransform)>,
){
 if state.done{return;}
 let Some(inv)=state.inventory.as_ref() else{return;};
 if matches!(server.get_load_state(inv.id()),Some(LoadState::Failed(_))){panic!("OCP_LAB_IMPORT_FAILED inventory load");}
 let Some(data)=data.get(inv) else{return;};let expected=data.0.as_ref().expect("OCP_LAB_IMPORT_FAILED invalid inventory");
 let mut total=0;let mut world_vertices=0;let mut triangles=0;
 for(i,h)in state.handles.iter().enumerate(){
 if matches!(server.get_load_state(h.id()),Some(LoadState::Failed(_))){panic!("OCP_LAB_IMPORT_FAILED GLB load: {}",ASSETS[i].0);}
 let Some(g)=gltfs.get(h) else{return;};let e=&expected[i];
 assert_eq!(g.nodes.len(),e.nodes,"OCP_LAB_IMPORT_FAILED node count");
 assert_eq!(g.meshes.len(),e.nodes,"OCP_LAB_IMPORT_FAILED mesh count");
 assert_eq!(g.scenes.len(),1,"OCP_LAB_IMPORT_FAILED scene count");
 let material_names:BTreeSet<_>=e.primitives.iter().map(|p|p.material.as_str()).collect();
 assert_eq!(g.named_materials.len(),material_names.len(),"OCP_LAB_IMPORT_FAILED named material count");
 let mut handles=BTreeSet::new();
 for p in &e.primitives{
 let nh=g.named_nodes.get(p.node.as_str()).expect("OCP_LAB_IMPORT_FAILED node identity");
 let Some(node)=nodes.get(nh) else{return;};let mh=node.mesh.as_ref().expect("OCP_LAB_IMPORT_FAILED node mesh");
 let Some(gm)=gltf_meshes.get(mh) else{return;};
 assert_eq!(gm.primitives.len(),e.primitives.iter().filter(|x|x.node==p.node).count(),"OCP_LAB_IMPORT_FAILED primitive count");
 let prim=&gm.primitives[p.index];assert!(handles.insert(prim.mesh.id()),"OCP_LAB_IMPORT_FAILED repeated primitive handle");
 let Some(mesh)=meshes.get(&prim.mesh) else{return;};
 let Some(VertexAttributeValues::Float32x3(pos))=mesh.attribute(Mesh::ATTRIBUTE_POSITION) else{panic!("OCP_LAB_IMPORT_FAILED positions");};
 assert_eq!(pos.len(),p.vertices,"OCP_LAB_IMPORT_FAILED vertex count");
 assert_eq!(mesh.indices().map(|x|x.len()),Some(p.indices),"OCP_LAB_IMPORT_FAILED index count");
 let (lo,hi)=bounds(pos).expect("OCP_LAB_IMPORT_FAILED nonfinite mesh");assert!(near(lo,p.min)&&near(hi,p.max),"OCP_LAB_IMPORT_FAILED local bounds");
 let mat=prim.material.as_ref().expect("OCP_LAB_IMPORT_FAILED no material");
 assert_eq!(g.named_materials.get(p.material.as_str()),Some(mat),"OCP_LAB_IMPORT_FAILED material ownership");
 // Bevy 0.19 separates the source GltfMaterial from the PBR
 // extension's StandardMaterial subasset. The tagged PBR loader
 // assigns MaterialN/std to the spawned mesh entity.
 let material_index=g.materials.iter().position(|h|h.id()==mat.id()).expect("OCP_LAB_IMPORT_FAILED material index");
 let std:Handle<StandardMaterial>=server.load(format!("lab/{0}/{0}.glb#Material{material_index}/std",ASSETS[i].0));
 let Some(m)=materials.get(&std) else{return;};
 if p.material=="blade" {assert!(m.double_sided,"OCP_LAB_IMPORT_FAILED blade sidedness");}
 if p.material=="concrete-top"{assert!(m.base_color_texture.is_some(),"OCP_LAB_IMPORT_FAILED missing joint texture");}
 let found:Vec<_>=instances.iter().filter(|(mesh,_,_)|mesh.0.id()==prim.mesh.id()).collect();
 if found.is_empty(){return;}assert_eq!(found.len(),1,"OCP_LAB_IMPORT_FAILED primitive instance multiplicity");
 let (_,instance_mat,t)=found[0];assert_eq!(instance_mat.0.id(),std.id(),"OCP_LAB_IMPORT_FAILED instance material");
 // Wait for propagation, then assert a proper single half-turn and all
 // transformed vertex bounds, not just the root's translation.
 let translation=placement(i);let origin=t.transform_point(Vec3::ZERO);
 if !near(origin,translation){return;}
 assert!(near(t.transform_point(Vec3::X),translation-Vec3::X)&&near(t.transform_point(Vec3::Y),translation+Vec3::Y)&&near(t.transform_point(Vec3::Z),translation-Vec3::Z),"OCP_LAB_IMPORT_FAILED transform");
 let mut wl=Vec3::splat(f32::INFINITY);let mut wh=Vec3::splat(f32::NEG_INFINITY);
 for v in pos{let q=t.transform_point(Vec3::from_array(*v));assert!(q.is_finite());wl=wl.min(q);wh=wh.max(q);}
 let expected_lo=translation+Vec3::new(-p.max.x,p.min.y,-p.max.z);let expected_hi=translation+Vec3::new(-p.min.x,p.max.y,-p.min.z);
 assert!(near(wl,expected_lo)&&near(wh,expected_hi),"OCP_LAB_IMPORT_FAILED world bounds");
 total+=1;world_vertices+=pos.len();triangles+=p.indices/3;
 }
 }
 assert_eq!((total,world_vertices,triangles),(135,72588,24416),"OCP_LAB_IMPORT_FAILED totals");
 for a in ASSETS{info!("OCP_LAB_ASSET_VERIFIED name={} sha256={} nodes={} primitives={} triangles={}",a.0,a.2,a.3,a.4,a.6);}
 info!("OCP_LAB_IMPORT_VERIFIED assets=5 primitives={total} primitive_vertices={world_vertices} triangles={triangles} elapsed_ms={:.3}",(time.elapsed_secs_f64()-state.start)*1000.);
 state.inspection=expected.iter().enumerate().map(|(i,a)|{
 let lo=a.primitives.iter().map(|p|p.min).fold(Vec3::splat(f32::INFINITY),Vec3::min);
 let hi=a.primitives.iter().map(|p|p.max).fold(Vec3::splat(f32::NEG_INFINITY),Vec3::max);
 let t=placement(i);
 InspectionAsset{name:ASSETS[i].0,id:ASSETS[i].1,variant:a.variant.clone(),triangles:ASSETS[i].6,min:t+Vec3::new(-hi.x,lo.y,-hi.z),max:t+Vec3::new(-lo.x,hi.y,-lo.z)}
 }).collect();
 state.done=true;
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn rejects_invalid(){for s in ["","OCP-LAB-IMPORT-V1\n","OCP-LAB-IMPORT-V1\nprimitive\ta\tb\t0\t1\t3\tm\t0\t0\t0\t1\t1\t1","OCP-LAB-IMPORT-V1\nasset\tsidewalk\tA09.road.04\tv\tbad\t1\t2\t48\t36"]{assert!(parse(s).is_err());}}
}
