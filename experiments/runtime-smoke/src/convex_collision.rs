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
struct Convex {planes:Vec<Plane>, vertices:Vec<Vec3>}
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
    let c=Convex{planes,vertices:v.to_vec()};c.check(v,inside);c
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
        let c=Convex{planes,vertices:points.clone()};c.check(&points,inside);c
    }).collect()
}

// Continuous separating-axis test for an axis-aligned translating box.
// Include convex face normals, box axes, and cross products of box axes
// with every vertex-pair direction (a superset of actual convex edge axes).
// Extra axes cannot reject a real intersection in exact arithmetic.
#[derive(Debug)]
struct AxisRange {axis:Vec3,lo:f32,hi:f32}
fn axes(poly:&Convex)->Vec<AxisRange>{
    let mut dirs=vec![Vec3::X,Vec3::Y,Vec3::Z];
    dirs.extend(poly.planes.iter().map(|p|p.normal));
    for (i,&a) in poly.vertices.iter().enumerate(){
        for &b in &poly.vertices[i+1..]{
            for axis in [Vec3::X,Vec3::Y,Vec3::Z]{
                let v=(b-a).cross(axis);
                if v.length_squared()>1e-12{dirs.push(v.normalize());}
            }
        }
    }
    dirs.into_iter().map(|axis|{
        let (mut lo,mut hi)=(f32::INFINITY,f32::NEG_INFINITY);
        for &p in &poly.vertices{let d=p.dot(axis);lo=lo.min(d);hi=hi.max(d);}
        AxisRange{axis,lo,hi}
    }).collect()
}
fn volume_hit(axes:&[AxisRange],a:Vec3,b:Vec3,half:Vec3)->Option<f32>{
    assert!(a.is_finite()&&b.is_finite()&&half.is_finite()&&half.cmpge(Vec3::ZERO).all());
    let (mut enter,mut leave)=(0_f32,1_f32);
    for p in axes{
        let extent=p.axis.abs().dot(half);
        let start=p.axis.dot(a);
        let delta=p.axis.dot(b-a);
        let lo=p.lo-extent;let hi=p.hi+extent;
        if delta==0.{if start<lo||start>hi{return None;}}
        else{
            let x=(lo-start)/delta;let y=(hi-start)/delta;
            enter=enter.max(x.min(y));leave=leave.min(x.max(y));
            if enter>leave{return None;}
        }
    }
    Some(enter)
}
fn volume_union(parts:&[Vec<AxisRange>],a:Vec3,b:Vec3,half:Vec3)->Option<f32>{
    parts.iter().filter_map(|p|volume_hit(p,a,b,half)).min_by(f32::total_cmp)
}
fn verify_volumes(slab:&Convex,stem:&[Convex]){
    let slab=axes(slab);
    let stem:Vec<_>=stem.iter().map(axes).collect();
    // Bounded upright test box: 0.5 x 1.8 x 0.4 m, not a final human shape.
    let half=Vec3::new(0.25,0.9,0.2);
    let hit=|a,b|volume_hit(&slab,local(0,world(0,a)),local(0,world(0,b)),half);
    let mut samples=0;
    let mut segments=0;
    // Three longitudinal lanes; use exact support height from a downward
    // sweep, then travel with a 1 mm skin above the highest footprint point.
    for x in [-0.6,0.,0.6]{
        let mut prev:Option<Vec3>=None;
        for i in 0..=54{
            let z=0.3+i as f32*0.1;
            let a=Vec3::new(x,1.1,z);let b=Vec3::new(x,0.7,z);
            let t=hit(a,b).expect("body support missed");
            let contact=a.lerp(b,t);
            let expected=0.9-0.015*(x-half.x);
            assert!((contact.y-expected).abs()<1e-4);
            let p=contact+Vec3::Y*0.001;
            assert!(hit(p,p).is_none());
            if let Some(q)=prev{
                assert!((p.y-q.y).abs()<1e-4,"seam step");
                assert!(hit(q,p).is_none(),"body snagged on seam");
                segments+=1;
            }
            prev=Some(p);samples+=1;
        }
    }
    // Traverse across the crossfall with the same footprint support rule.
    let mut prev:Option<Vec3>=None;
    for i in 0..=12{
        let x=-0.6+i as f32*0.1;
        let a=Vec3::new(x,1.1,3.);let b=Vec3::new(x,0.7,3.);
        let t=hit(a,b).expect("crossfall support missed");
        let p=a.lerp(b,t)+Vec3::Y*0.001;
        assert!((p.y-0.001-(0.9-0.015*(x-half.x))).abs()<1e-4);
        if let Some(q)=prev{assert!(hit(q,p).is_none());segments+=1;}
        prev=Some(p);samples+=1;
    }
    assert!(hit(Vec3::new(1.2,1.1,3.),Vec3::new(1.2,0.7,3.)).is_none());
    assert_eq!((samples,segments),(178,174));
    let stem_hit=|a,b,h|volume_union(&stem,local(4,world(4,a)),local(4,world(4,b)),h);
    assert!(stem_hit(Vec3::new(0.35,0.9,-1.),Vec3::new(0.35,0.9,1.),half).is_some());
    assert!(stem_hit(Vec3::new(0.7,0.9,-1.),Vec3::new(0.7,0.9,1.),half).is_none());
    assert!(stem_hit(Vec3::new(-3.,21.5,0.),Vec3::new(3.,21.5,0.),Vec3::splat(0.1)).is_none());
    // Vertical contact at stem top occurs when the lower box face reaches y=20.
    let a=Vec3::new(0.,22.,0.);let b=Vec3::new(0.,19.,0.);
    let t=stem_hit(a,b,Vec3::splat(0.1)).unwrap();
    assert!((a.lerp(b,t).y-20.1).abs()<1e-4);
    info!("OCP_VOLUME_SUPPORT_VERIFIED samples={samples} segments={segments} stem=true");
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
    verify_volumes(&slab,&stem);
    info!("OCP_STATIC_CONVEX_QUERIES_VERIFIED sidewalk=1 stem=1 stem_sections=3 seam_samples=27 canopy_excluded=true");
}

#[cfg(test)]
mod tests{
    use super::*;
    #[test]fn finite_box_detects_offset_and_corner_misses(){
        let v:Vec<_>=(0..8).map(|i|Vec3::new((i&1) as f32,((i>>1)&1) as f32,((i>>2)&1) as f32)).collect();
        let p=axes(&prism(&v));let h=Vec3::splat(0.2);
        let a=Vec3::new(-1.,1.1,0.5);let b=Vec3::new(2.,1.1,0.5);
        assert!((volume_hit(&p,a,b,h).unwrap()-0.8/3.).abs()<EPS);
        assert!(volume_hit(&p,a,b,Vec3::ZERO).is_none());
        assert!(volume_hit(&p,a+Vec3::Y*0.2,b+Vec3::Y*0.2,h).is_none());
        assert_eq!(volume_hit(&p,Vec3::splat(0.5),Vec3::splat(0.5),h),Some(0.));
    }
    #[test]fn prism_closed_interval(){
        let v:Vec<_>=(0..8).map(|i|Vec3::new((i&1) as f32,((i>>1)&1) as f32,((i>>2)&1) as f32)).collect();
        let p=prism(&v);
        assert!((p.hit(Vec3::new(-1.,0.5,0.5),Vec3::new(2.,0.5,0.5)).unwrap()-1./3.).abs()<EPS);
        assert_eq!(p.hit(Vec3::splat(0.5),Vec3::splat(0.5)),Some(0.));
        assert_eq!(p.hit(Vec3::new(-1.,1.1,0.5),Vec3::new(2.,1.1,0.5)),None);
        assert_eq!(p.hit(Vec3::new(-1.,1.,0.5),Vec3::new(0.,1.,0.5)),Some(1.));
    }
}
