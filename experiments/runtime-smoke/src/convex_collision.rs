//! Exact bounded convex queries for the sidewalk and piecewise palm stem.
//! Local coordinates avoid loss of precision from distant world translations.
use bevy::prelude::*;
const EPS:f32=1e-5;
#[derive(Clone,Copy,Debug)]
struct Plane { normal:Vec3, point:Vec3 }
impl Plane {
    fn face(a:Vec3,b:Vec3,c:Vec3,inside:Vec3)->Option<Self>{
        let cross=(b-a).cross(c-a);
        if cross.length_squared()<1e-12{return None;}
        let mut normal=cross.normalize();
        if normal.dot(inside-a)>0.{normal=-normal;}
        Some(Self{normal,point:a})
    }
    fn distance(self,p:Vec3)->f32{self.normal.dot(p-self.point)}
}
#[derive(Debug)]
struct Convex {planes:Vec<Plane>}
impl Convex {
    fn hit(&self,a:Vec3,b:Vec3)->Option<f32>{
        assert!(a.is_finite()&&b.is_finite());
        let (mut enter,mut leave)=(0_f32,1_f32);
        for &p in &self.planes{
            let da=p.distance(a);let db=p.distance(b);
            if da>0.&&db>0.{return None;}
            if da>0.{enter=enter.max(da/(da-db));}
            else if db>0.{leave=leave.min(da/(da-db));}
            if enter>leave{return None;}
        }
        Some(enter)
    }
    fn check(&self,vertices:&[Vec3],inside:Vec3){
        assert!(self.planes.iter().all(|p|p.distance(inside)<0.));
        assert!(vertices.iter().all(|&v|self.planes.iter().all(|p|p.distance(v)<=EPS)));
    }
}
fn xz(p:Vec3)->Vec2{Vec2::new(p.x,p.z)}
fn center(v:&[Vec3])->Vec3{v.iter().copied().sum::<Vec3>()/(v.len() as f32)}
fn prism(v:&[Vec3])->Convex{
    assert_eq!(v.len(),8);
    let inside=center(v);let mut planes:Vec<Plane>=Vec::new();
    // Enumerate supporting faces of the small exact eight-vertex prism.
    // Coplanar face triangles reduce to a single plane.
    for i in 0..v.len(){for j in i+1..v.len(){for k in j+1..v.len(){
        let Some(p)=Plane::face(v[i],v[j],v[k],inside)else{continue;};
        if v.iter().any(|&x|p.distance(x)>EPS){continue;}
        if planes.iter().any(|q|q.normal.distance(p.normal)<EPS&&q.distance(p.point).abs()<EPS){continue;}
        planes.push(p);
    }}}
    assert_eq!(planes.len(),6);
    let c=Convex{planes};c.check(v,inside);c
}
fn stem(v:&[Vec3])->Vec<Convex>{
    assert_eq!(v.len(),96);
    let mut vertices=v.to_vec();
    vertices.sort_by(|a,b|a.y.total_cmp(&b.y));
    let mut rings:Vec<Vec<Vec3>>=Vec::new();
    for p in vertices{
        if rings.last().is_none_or(|r|r[0].y!=p.y){rings.push(Vec::new());}
        rings.last_mut().unwrap().push(p);
    }
    assert_eq!(rings.len(),4);
    for ring in &mut rings{
        assert_eq!(ring.len(),24);
        ring.sort_by(|a,b|a.z.atan2(a.x).total_cmp(&b.z.atan2(b.x)));
        let radius=xz(ring[0]).length();
        assert!(radius>0.);
        for i in 0..24{
            let a=xz(ring[i]);let b=xz(ring[(i+1)%24]);
            assert!((a.length()-radius).abs()<EPS);
            assert!((a.normalize().dot(b.normalize())-(std::f32::consts::TAU/24.).cos()).abs()<EPS);
        }
    }
    rings.windows(2).map(|pair|{
        let lo=&pair[0];let hi=&pair[1];assert!(hi[0].y>lo[0].y);
        let mut points=lo.clone();points.extend_from_slice(hi);
        let inside=center(&points);
        let mut planes=vec![Plane{normal:Vec3::NEG_Y,point:lo[0]},Plane{normal:Vec3::Y,point:hi[0]}];
        for i in 0..24{
            let j=(i+1)%24;
            assert!(xz(lo[i]).normalize().distance(xz(hi[i]).normalize())<EPS);
            let p=Plane::face(lo[i],lo[j],hi[i],inside).expect("stem face");
            assert!(p.distance(hi[j]).abs()<EPS);
            planes.push(p);
        }
        let c=Convex{planes};c.check(&points,inside);c
    }).collect()
}
fn union_hit(parts:&[Convex],a:Vec3,b:Vec3)->Option<f32>{
    parts.iter().filter_map(|p|p.hit(a,b)).min_by(f32::total_cmp)
}
fn world(i:usize,p:Vec3)->Vec3{crate::lab::placement(i)+Vec3::new(-p.x,p.y,-p.z)}
fn local(i:usize,p:Vec3)->Vec3{let q=p-crate::lab::placement(i);Vec3::new(-q.x,q.y,-q.z)}
pub(crate) fn verify(sidewalk:&[Vec3],palm:&[Vec3]){
    let slab=prism(sidewalk);let stem=stem(palm);
    let hit_slab=|a,b|slab.hit(local(0,world(0,a)),local(0,world(0,b)));
    let hit_stem=|a,b|union_hit(&stem,local(4,world(4,a)),local(4,world(4,b)));
    // Independent archived dimensions: 1.8 m wide, 27 mm crossfall, 6 m long.
    // Probe both sides of each decorative seam and its center.
    for seam in [1.5,3.,4.5]{
        for dz in [-0.003,0.,0.003]{
            for x in [-0.8,0.,0.8]{
                let z=seam+dz;
                let a=Vec3::new(x,0.2,z);let b=Vec3::new(x,-0.2,z);
                let t=hit_slab(a,b).expect("sidewalk support missed");
                let y=a.lerp(b,t).y;
                assert!((y+x*0.015).abs()<1e-5,"sidewalk crossfall");
            }
        }
    }
    assert!(hit_slab(Vec3::new(0.,0.03,-0.1),Vec3::new(0.,0.03,6.1)).is_none());
    let t=hit_slab(Vec3::new(0.,-0.05,-1.),Vec3::new(0.,-0.05,7.)).unwrap();
    assert!((t-0.125).abs()<EPS);
    assert!(hit_slab(Vec3::new(0.95,0.2,3.),Vec3::new(0.95,-0.2,3.)).is_none());
    // Exact tapered 24-gon, not a cylinder or whole-canopy envelope.
    assert_eq!(stem.len(),3);
    for (y,r) in [(0.6,0.256),(1.2,0.192),(10.3,0.176),(19.4,0.16),(19.7,0.16)]{
        let a=Vec3::new(1.,y,0.);let b=Vec3::new(-1.,y,0.);
        let t=hit_stem(a,b).expect("stem missed");
        assert!((a.lerp(b,t).x-r).abs()<1e-4,"stem vertex radius");
        let theta=std::f32::consts::PI/24.;
        let n=Vec3::new(theta.cos(),0.,theta.sin());
        let a=n+Vec3::Y*y;let b=-n+Vec3::Y*y;
        let t=hit_stem(a,b).expect("stem face missed");
        assert!((a.lerp(b,t).dot(n)-r*theta.cos()).abs()<1e-4,"stem polygon apothem");
    }
    assert!(hit_stem(Vec3::new(0.25,10.,-1.),Vec3::new(0.25,10.,1.)).is_none());
    assert!(hit_stem(Vec3::new(-3.,21.,0.),Vec3::new(3.,21.,0.)).is_none());
    let t=hit_stem(Vec3::new(0.,21.,0.),Vec3::new(0.,19.,0.)).unwrap();
    assert!((t-0.5).abs()<EPS);
    info!("OCP_STATIC_CONVEX_QUERIES_VERIFIED sidewalk=1 stem=1 stem_sections=3 seam_samples=27 canopy_excluded=true");
}

#[cfg(test)]
mod tests{
    use super::*;
    #[test]fn prism_closed_interval(){
        let v:Vec<_>=(0..8).map(|i|Vec3::new((i&1) as f32,((i>>1)&1) as f32,((i>>2)&1) as f32)).collect();
        let p=prism(&v);
        assert!((p.hit(Vec3::new(-1.,0.5,0.5),Vec3::new(2.,0.5,0.5)).unwrap()-1./3.).abs()<EPS);
        assert_eq!(p.hit(Vec3::splat(0.5),Vec3::splat(0.5)),Some(0.));
        assert_eq!(p.hit(Vec3::new(-1.,1.1,0.5),Vec3::new(2.,1.1,0.5)),None);
        assert_eq!(p.hit(Vec3::new(-1.,1.,0.5),Vec3::new(0.,1.,0.5)),Some(1.));
    }
}
