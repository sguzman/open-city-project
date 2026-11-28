//! P-HUMAN-01, synthetic scale reference only. No collider, rig or behavior.
use bevy::{mesh::VertexAttributeValues,prelude::*};
use crate::lab::InspectionAsset;

const RADIUS:f32=0.25;
const HEIGHT:f32=1.75;
const CENTER:f32=HEIGHT/2.;
const EYE:f32=1.62;
const CYLINDER:f32=HEIGHT-2.*RADIUS;
const ANCHORS:[(&str,Vec3);4]=[
    ("human/ground",Vec3::ZERO),
    ("human/center",Vec3::new(0.,CENTER,0.)),
    ("human/eye",Vec3::new(0.,EYE,0.)),
    ("human/facing",Vec3::new(0.,CENTER,RADIUS)),
];
#[derive(Resource,Default)]
pub struct HumanState{pub(crate) ready:bool,triangles:usize}

pub(crate) fn inspection(state:&HumanState)->InspectionAsset{
    let p=crate::lab::placement(5);
    InspectionAsset{name:"human",id:"P-HUMAN-01",variant:"HUMAN SCALE PLACEHOLDER / collision disabled".into(),triangles:state.triangles,min:p+Vec3::new(-RADIUS,0.,-RADIUS),max:p+Vec3::new(RADIUS,HEIGHT,RADIUS)}
}
pub fn setup(mut commands:Commands,mut meshes:ResMut<Assets<Mesh>>,mut materials:ResMut<Assets<StandardMaterial>>,mut state:ResMut<HumanState>){
    let mesh:Mesh=Capsule3d::new(RADIUS,CYLINDER).into();
    let Some(VertexAttributeValues::Float32x3(pos))=mesh.attribute(Mesh::ATTRIBUTE_POSITION)else{panic!("human mesh positions");};
    let(mut lo,mut hi)=(Vec3::splat(f32::INFINITY),Vec3::splat(f32::NEG_INFINITY));
    for &p in pos{let p=Vec3::from_array(p);assert!(p.is_finite());lo=lo.min(p);hi=hi.max(p);}
    assert!((lo.y+CENTER).abs()<1e-5&&(hi.y-CENTER).abs()<1e-5);
    assert!((lo.x+RADIUS).abs()<1e-5&&(hi.x-RADIUS).abs()<1e-5&&(lo.z+RADIUS).abs()<1e-5&&(hi.z-RADIUS).abs()<1e-5);
    state.triangles=mesh.indices().expect("indexed capsule").len()/3;
    assert!(state.triangles>0);
    let capsule=meshes.add(mesh);
    let neutral=materials.add(Color::srgb(0.54,0.60,0.64));
    let eye=materials.add(StandardMaterial{base_color:Color::srgb(1.,0.8,0.15),unlit:true,..default()});
    let forward=materials.add(StandardMaterial{base_color:Color::srgb(0.05,0.8,1.),unlit:true,..default()});
    let cross=meshes.add(Cuboid::new(0.54,0.018,0.018));
    let marker=meshes.add(Cuboid::new(0.08,0.08,0.08));
    commands.spawn((Name::new("lab/human"),Visibility::Hidden,Transform::from_translation(crate::lab::placement(5)).with_rotation(Quat::from_rotation_y(std::f32::consts::PI))))
    .with_children(|p|{
        p.spawn((Name::new("human/capsule"),Mesh3d(capsule),MeshMaterial3d(neutral),Transform::from_xyz(0.,CENTER,0.)));
        for (name,v) in ANCHORS{p.spawn((Name::new(name),Transform::from_translation(v),Visibility::Inherited));}
        // Eye height line crosses the visible silhouette; actual anchor stays
        // on centerline. Front marker is centered on the specified surface.
        p.spawn((Mesh3d(cross),MeshMaterial3d(eye),Transform::from_xyz(0.,EYE,0.)));
        p.spawn((Mesh3d(marker),MeshMaterial3d(forward),Transform::from_xyz(0.,CENTER,RADIUS)));
    });
}
pub fn verify(mut state:ResMut<HumanState>,nodes:Query<(&Name,&GlobalTransform)>){
    if state.ready{return;}
    let p=crate::lab::placement(5);
    for(name,local)in ANCHORS.into_iter().chain([("human/capsule",Vec3::new(0.,CENTER,0.))]){
        let mut matches=nodes.iter().filter(|(n,_)|n.as_str()==name);
        let Some((_,t))=matches.next()else{return;};
        assert!(matches.next().is_none());
        let expected=p+Vec3::new(-local.x,local.y,-local.z);
        if t.translation().distance(expected)>1e-4{return;}
        assert!((t.transform_point(Vec3::Z)-t.translation()).distance(Vec3::NEG_Z)<1e-4);
    }
    assert!(state.triangles>0);
    state.ready=true;
    info!("OCP_HUMAN_PLACEHOLDER_VERIFIED id=P-HUMAN-01 height_m=1.75 radius_m=0.25 eye_m=1.62 anchors=4 collision=disabled triangles={}",state.triangles);
}
#[cfg(test)]
mod tests{
    use super::*;
    #[test]fn contract(){assert_eq!(CYLINDER,1.25);assert_eq!(CENTER,0.875);assert!(EYE<HEIGHT);assert_eq!(ANCHORS[3].1.z,RADIUS);}
}
