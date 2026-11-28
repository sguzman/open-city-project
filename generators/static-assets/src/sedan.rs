//! Fixed sedan clipping kernel. Canonical simplex support and active plane IDs
//! define logical vertex identity; coordinate bins are only an independent audit.
use crate::{V,sub,cross,dot,volume};
use ocp_geometry_fixtures::{Mesh,validate_closed};
use std::collections::{BTreeMap,BTreeSet};
const E:f64=1e-9;
const VE:f64=1e-12;
pub const STATIONS:[[f64;5];7]=[
 [0.,0.82,0.42,0.55,0.72],[0.225,0.99,0.6,0.66,0.83],
 [0.35,0.98,0.73,0.75,0.94],[0.51,0.97,0.76,0.76,1.],
 [0.66,0.98,0.72,0.75,0.94],[0.8041666666666667,1.,0.58,0.65,0.81],
 [1.,0.83,0.43,0.55,0.67],
];
pub const DIMENSIONS:[f64;18]=[4.8,1.82,1.43,2.78,0.94,1.08,1.57,1.59,0.32,0.215,0.14,0.2032,0.285,0.085,0.085,48.,0.015,0.8];
type Plane=(usize,f64);
type Tet=[usize;4];
type Polygon=Vec<Key>;
type Polyhedron=Vec<Polygon>;
#[derive(Clone,Debug,PartialEq,Eq,PartialOrd,Ord)]
pub struct Key{pub support:Vec<usize>,pub active:Vec<usize>}
#[derive(Clone,Debug)]
pub struct Clearance{pub min:V,pub max:V}
pub struct Body{
 pub mesh:Mesh,pub roles:Vec<usize>,pub boundary_keys:Vec<Key>,pub clearance:Vec<Clearance>,
 pub input_volume:f64,pub retained_volume:f64,pub removed_volume:f64,
 pub fragments:usize,pub canonical_vertices:usize,pub observations:usize,pub max_scatter:f64,pub max_residual:f64,
}
fn add(a:V,b:V)->V{std::array::from_fn(|i|a[i]+b[i])}
fn mul(a:V,s:f64)->V{a.map(|v|v*s)}
fn norm(a:V)->f64{dot(a,a).sqrt()}
fn mean(a:impl Iterator<Item=V>)->V{let(s,n)=a.fold(([0.;3],0),|(s,n),v|(add(s,v),n+1));mul(s,1./n as f64)}
fn signed(t:[V;4])->f64{dot(sub(t[1],t[0]),cross(sub(t[2],t[0]),sub(t[3],t[0])))/6.}
fn bin(v:V)->[i64;3]{v.map(|x|(x/E).round() as i64)}
fn raw_faces(t:Tet)->[[usize;3];4]{[[t[0],t[2],t[1]],[t[0],t[1],t[3]],[t[0],t[3],t[2]],[t[1],t[2],t[3]]]}
fn opposite<T:Eq>(a:&[T],b:&[T])->bool{if a.len()!=b.len()||a.is_empty(){return false;}b.iter().position(|v|v==&a[0]).is_some_and(|j|a.iter().enumerate().all(|(i,x)|x==&b[(j+b.len()-i)%b.len()]))}
fn sorted<T:Ord+Clone>(a:&[T])->Vec<T>{let mut a=a.to_vec();a.sort();a}
fn dedup(a:Vec<Key>)->Vec<Key>{let mut seen=BTreeSet::new();a.into_iter().filter(|x|seen.insert(x.clone())).collect()}
struct Identity<'a>{original:&'a[V],planes:&'a[Plane],by_key:BTreeMap<Key,V>,by_bin:BTreeMap<[i64;3],Key>,max_scatter:f64,max_residual:f64}
impl Identity<'_>{
 fn classify(&mut self,v:V,t:Tet)->Result<Key,&'static str>{
  let points=t.map(|i|self.original[i]);let total=signed(points);
  let weights:[f64;4]=std::array::from_fn(|i|{let mut p=points;p[i]=v;signed(p)/total});
  if weights.iter().any(|w|!w.is_finite()||*w< -E||*w>1.+E)||(weights.iter().sum::<f64>()-1.).abs()>E{return Err("invalid barycentric weights");}
  let reconstructed=weights.iter().zip(points).fold([0.;3],|a,(w,p)|add(a,mul(p,*w)));
  let residual=norm(sub(v,reconstructed));if residual>=E{return Err("barycentric residual");}self.max_residual=self.max_residual.max(residual);
  let mut support:Vec<_>=t.into_iter().zip(weights).filter_map(|(id,w)|(w>E).then_some(id)).collect();support.sort();
  if support.is_empty(){return Err("empty support");}
  let active:Vec<_>=self.planes.iter().enumerate().filter_map(|(i,(a,x))|((v[*a]-x).abs()<=E).then_some(i)).collect();
  let origin=self.original[support[0]];let basis:Vec<_>=support[1..].iter().map(|i|sub(self.original[*i],origin)).collect();
  let mut rows:Vec<Vec<f64>>=active.iter().map(|i|basis.iter().map(|b|b[self.planes[*i].0]).collect()).collect();
  let dim=basis.len();let mut rank=0;
  for j in 0..dim{if let Some(pivot)=(rank..rows.len()).find(|i|rows[*i][j].abs()>E){rows.swap(rank,pivot);let row=rows[rank].clone();for r in rows.iter_mut().skip(rank+1){let s=r[j]/row[j];for k in j..dim{r[k]-=s*row[k];}}rank+=1;}}
  if rank!=dim{return Err("underdetermined canonical provenance");}
  let key=Key{support,active};let coord=bin(v);
  if let Some(prior)=self.by_key.get(&key){let scatter=norm(sub(v,*prior));if scatter>=E||bin(*prior)!=coord{return Err("canonical coordinate disagreement");}self.max_scatter=self.max_scatter.max(scatter);}
  else{self.by_key.insert(key.clone(),v);}
  if let Some(prior)=self.by_bin.get(&coord){if prior!=&key{return Err("coordinate bin aliases canonical identities");}}
  else{self.by_bin.insert(coord,key.clone());}
  Ok(key)
 }
 fn v(&self,k:&Key)->V{self.by_key[k]}
 fn poly_volume(&self,fs:&Polyhedron)->f64{fs.iter().map(|f|(1..f.len()-1).map(|i|dot(self.v(&f[0]),cross(self.v(&f[i]),self.v(&f[i+1])))/6.).sum::<f64>()).sum()}
 fn clip(&mut self,fs:&Polyhedron,t:Tet,axis:usize,value:f64,side:f64)->Result<Polyhedron,&'static str>{
  let mut out=Vec::new();let mut cap=Vec::new();
  for f in fs{let mut g=Vec::new();for j in 0..f.len(){let k=&f[j];let l=&f[(j+1)%f.len()];let x=self.v(k);let y=self.v(l);let dx=side*(x[axis]-value);let dy=side*(y[axis]-value);
    if dx<=E{g.push(k.clone());if dx.abs()<=E{cap.push(k.clone());}}
    if (dx>E&&dy< -E)||(dx< -E&&dy>E){let mut w=add(x,mul(sub(y,x),dx/(dx-dy)));w[axis]=value;let id=self.classify(w,t)?;g.push(id.clone());cap.push(id);}
   }let g=dedup(g);if g.len()>=3{out.push(g);}}
  let mut q=dedup(cap);if q.len()>=3{let m=mean(q.iter().map(|k|self.v(k)));let u=(axis+1)%3;let w=(axis+2)%3;q.sort_by(|a,b|{let x=self.v(a);let y=self.v(b);(side*(x[w]-m[w]).atan2(x[u]-m[u])).total_cmp(&(side*(y[w]-m[w]).atan2(y[u]-m[u])))});out.push(q);}
  Ok(out)
 }
}
fn tetra_separated(a:[V;4],b:[V;4])->bool{
 let edges=|t:[V;4]|{let mut e=Vec::new();for i in 0..4{for j in i+1..4{e.push(sub(t[j],t[i]));}}e};
 let normals=|t:[V;4]|raw_faces([0,1,2,3]).map(|f|cross(sub(t[f[1]],t[f[0]]),sub(t[f[2]],t[f[0]])));
 let ea=edges(a);let eb=edges(b);let mut axes=Vec::from(normals(a));axes.extend(normals(b));for x in ea{for y in &eb{axes.push(cross(x,*y));}}
 axes.into_iter().any(|n|{let l=norm(n);if l<1e-12{return false;}let x=a.map(|v|dot(v,n)/l);let y=b.map(|v|dot(v,n)/l);let range=|q:[f64;4]|(q.into_iter().fold(f64::INFINITY,f64::min),q.into_iter().fold(f64::NEG_INFINITY,f64::max));let(x0,x1)=range(x);let(y0,y1)=range(y);x1<=y0+E||y1<=x0+E})
}
fn contains_triangle(t:[V;3],f:&Polygon,ids:&Identity)->bool{
 let n=cross(sub(t[1],t[0]),sub(t[2],t[0]));let l=norm(n);
 f.iter().all(|k|{let v=ids.v(k);(dot(sub(v,t[0]),n)/l).abs()<=E&&(0..3).all(|i|{let edge=sub(t[(i+1)%3],t[i]);dot(cross(edge,sub(v,t[i])),n)/(l*norm(edge))>=-E})})
}
fn verify_links(mesh:&Mesh)->Result<(),&'static str>{
 validate_closed(mesh)?;
 let mut links=vec![BTreeMap::<usize,Vec<usize>>::new();mesh.vertices.len()];let mut edges=BTreeSet::new();let mut faces=BTreeSet::new();
 for t in &mesh.triangles{if !faces.insert(sorted(t)){return Err("duplicate triangle");}for j in 0..3{let a=t[j];let b=t[(j+1)%3];let c=t[(j+2)%3];edges.insert((a.min(b),a.max(b)));links[a].entry(b).or_default().push(c);links[a].entry(c).or_default().push(b);}}
 if mesh.vertices.len()+mesh.triangles.len()!=edges.len()+2{return Err("Euler characteristic");}
 for l in &links{if l.is_empty()||l.values().any(|a|a.len()!=2){return Err("vertex link degree");}let mut seen=BTreeSet::new();let mut q=vec![*l.keys().next().unwrap()];while let Some(i)=q.pop(){if seen.insert(i){q.extend(&l[&i]);}}if seen.len()!=l.len(){return Err("disconnected vertex link");}}
 let mut seen=BTreeSet::new();let mut q=vec![0];while let Some(i)=q.pop(){if seen.insert(i){q.extend(links[i].keys().copied());}}if seen.len()!=mesh.vertices.len(){return Err("disconnected body");}Ok(())
}
pub fn body(dim:[f64;18],stations:[[f64;5];7])->Result<Body,&'static str>{
 if dim!=DIMENSIONS||stations!=STATIONS{return Err("unsupported sedan tuple");}
 let [length,width,height,wheelbase,_front_overhang,rear_overhang,front_track,rear_track,radius,tire_width,ground,_bore,_shoulder,_tread,_rim,_segments,margin,sill]=dim;
 let mut original=Vec::new();for [u,wf,hf,cf,kf] in stations{let z=-wheelbase/2.-rear_overhang+u*length;let w=wf*width/2.;let c=w*cf;let h=hf*height;let k=kf*height;let l=w*sill;original.extend([[-l,ground,z],[-w,h,z],[-c,k,z],[c,k,z],[w,h,z],[l,ground,z]]);}
 let mut tets=Vec::new();for s in 0..6{for j in 1..5{let(a,b,c)=(s*6,s*6+j,s*6+j+1);let (aa,bb,cc)=(a+6,b+6,c+6);for mut t in [[a,b,c,cc],[a,b,bb,cc],[a,aa,bb,cc]]{let v=signed(t.map(|i|original[i]));if v.abs()<=VE{return Err("degenerate tetrahedron");}if v<0.{t.swap(0,1);}tets.push(t);}}}
 let mut raw=BTreeMap::<Vec<usize>,Vec<[usize;3]>>::new();for &t in &tets{for f in raw_faces(t){raw.entry(sorted(&f)).or_default().push(f);}}
 let mut raw_boundary=Vec::new();for a in raw.values(){match a.as_slice(){[f]=>raw_boundary.push(f.map(|i|original[i])),[a,b] if opposite(a,b)=>{},_=>return Err("input face incidence")}}
 let input_volume=tets.iter().map(|t|signed(t.map(|i|original[i]))).sum::<f64>();
 let raw_volume=raw_boundary.iter().map(|f|dot(f[0],cross(f[1],f[2]))/6.).sum::<f64>();
 if tets.len()!=72||raw_boundary.len()!=80||(raw_volume-input_volume).abs()>=E{return Err("input partition volume/count");}
 for(i,a)in tets.iter().enumerate(){for b in tets.iter().skip(i+1){if !tetra_separated(a.map(|i|original[i]),b.map(|i|original[i])){return Err("tetrahedron overlap");}}}
 let mut clearance=Vec::new();for(track,z)in [(front_track,wheelbase/2.),(rear_track,-wheelbase/2.)]{for sign in [-1.,1.]{let x=sign*track/2.;let a=tire_width/2.;let d=radius+margin;clearance.push(Clearance{min:[if sign<0.{-width/2.-margin}else{x-a-margin},-margin,z-d],max:[if sign<0.{x+a+margin}else{width/2.+margin},2.*radius+margin,z+d]});}}
 let lo=[-width/2.,ground,original[0][2]];let hi=[width/2.,height,original[36][2]];
 let mut planes=Vec::new();for a in 0..3{let vals:BTreeSet<_>=clearance.iter().flat_map(|b|[b.min[a],b.max[a]]).map(|x|(x/E).round() as i64).collect();for v in vals{let v=v as f64*E;if v>lo[a]+E&&v<hi[a]-E{planes.push((a,v));}}}
 if planes.len()!=9{return Err("grid plane count");}
 let mut ids=Identity{original:&original,planes:&planes,by_key:BTreeMap::new(),by_bin:BTreeMap::new(),max_scatter:0.,max_residual:0.};
 let mut cells=Vec::<(Polyhedron,bool)>::new();let mut retained_volume=0.;let mut removed_volume=0.;let mut observations=0;let mut final_keys=BTreeSet::new();
 for &t in &tets{
  let mut initial=Vec::new();for f in raw_faces(t){let mut face=Vec::new();for i in f{face.push(ids.classify(original[i],t)?);}initial.push(face);}
  let mut cs=vec![initial];
  for &(a,v) in &planes{let mut ns=Vec::new();for fs in cs{let vs=dedup(fs.iter().flatten().cloned().collect());let ds:Vec<_>=vs.iter().map(|k|ids.v(k)[a]-v).collect();if ds.iter().all(|d|*d>=-E)||ds.iter().all(|d|*d<=E){ns.push(fs);continue;}for s in [-1.,1.]{let f=ids.clip(&fs,t,a,v,s)?;if ids.poly_volume(&f)<=VE{return Err("nonpositive fragment");}ns.push(f);}}cs=ns;}
  if (cs.iter().map(|f|ids.poly_volume(f)).sum::<f64>()-signed(t.map(|i|original[i]))).abs()>=E{return Err("per-tetra volume mismatch");}
  for fs in cs{let vs=dedup(fs.iter().flatten().cloned().collect());observations+=vs.len();final_keys.extend(vs.iter().cloned());let m=mean(vs.iter().map(|k|ids.v(k)));
   let inside=clearance.iter().any(|b|(0..3).all(|i|m[i]>b.min[i]+E&&m[i]<b.max[i]-E));
   if inside{if !clearance.iter().any(|b|vs.iter().all(|k|(0..3).all(|i|ids.v(k)[i]>=b.min[i]-E&&ids.v(k)[i]<=b.max[i]+E))){return Err("discard not contained");}removed_volume+=ids.poly_volume(&fs);}
   else{for b in &clearance{if !(0..3).any(|i|vs.iter().all(|k|ids.v(k)[i]<=b.min[i]+E)||vs.iter().all(|k|ids.v(k)[i]>=b.max[i]-E)){return Err("retained clearance violation");}}retained_volume+=ids.poly_volume(&fs);}
   cells.push((fs,!inside));
  }
 }
 if cells.len()!=594||cells.iter().filter(|(_,k)|*k).count()!=528||observations!=4040||final_keys.len()!=592||(retained_volume+removed_volume-input_volume).abs()>=E{return Err("fragment count/volume/provenance");}
 let mut incidence=BTreeMap::<Vec<Key>,Vec<(Polygon,bool)>>::new();for(fs,keep)in &cells{for f in fs{incidence.entry(sorted(f)).or_default().push((f.clone(),*keep));}}
 let mut boundary=Vec::new();let mut singleton=0;
 for a in incidence.values(){match a.as_slice(){[(f,keep)]=>{if raw_boundary.iter().filter(|t|contains_triangle(**t,f,&ids)).count()!=1{return Err("unattributed singleton");}singleton+=1;if *keep{boundary.push((f.clone(),0));}},[(f,k),(g,l)] if opposite(f,g)=>{if *k!=*l{boundary.push((if *k{f.clone()}else{g.clone()},1));}},_=>return Err("canonical face incidence")}}
 let boundary_keys:Vec<_>=boundary.iter().flat_map(|(f,_)|f.iter().cloned()).collect::<BTreeSet<_>>().into_iter().collect();
 if singleton!=330||boundary.len()!=407||boundary.iter().filter(|(_,r)|*r==0).count()!=296||boundary_keys.len()!=357{return Err("boundary count");}
 let mut vertices:Vec<_>=boundary_keys.iter().map(|k|ids.v(k)).collect();let map:BTreeMap<_,_>=boundary_keys.iter().cloned().enumerate().map(|(i,k)|(k,i)).collect();
 let mut triangles=Vec::new();let mut roles=Vec::new();
 for(f,role)in boundary{let center=mean(f.iter().map(|k|ids.v(k)));let c=vertices.len();vertices.push(center);for i in 0..f.len(){triangles.push([c,map[&f[i]],map[&f[(i+1)%f.len()]]]);roles.push(role);}}
 let mesh=Mesh{vertices,triangles};verify_links(&mesh)?;
 if mesh.vertices.len()!=764||mesh.triangles.len()!=1524||roles.iter().filter(|r|**r==0).count()!=1112||(volume(&mesh)-retained_volume).abs()>=E{return Err("boundary mesh budget/volume");}
 Ok(Body{mesh,roles,boundary_keys,clearance,input_volume,retained_volume,removed_volume,fragments:cells.len(),canonical_vertices:final_keys.len(),observations,max_scatter:ids.max_scatter,max_residual:ids.max_residual})
}
#[cfg(test)]
mod tests{
 use super::*;
 #[test]fn canonical_body(){let b=body(DIMENSIONS,STATIONS).unwrap();assert_eq!((b.mesh.vertices.len(),b.mesh.triangles.len(),b.fragments,b.canonical_vertices),(764,1524,594,592));assert!((b.retained_volume-7.8279158376615845).abs()<E);assert!((b.removed_volume-0.15198524405461605).abs()<E);assert_eq!(b.boundary_keys.len(),357);}
 #[test]fn repeat(){let a=body(DIMENSIONS,STATIONS).unwrap();let b=body(DIMENSIONS,STATIONS).unwrap();assert_eq!(a.mesh,b.mesh);assert_eq!(a.boundary_keys,b.boundary_keys);assert_eq!(a.roles,b.roles);}
 #[test]fn negative(){let mut p=DIMENSIONS;p[0]=4.9;assert!(body(p,STATIONS).is_err());let mut b=body(DIMENSIONS,STATIONS).unwrap();b.mesh.triangles.pop();assert!(verify_links(&b.mesh).is_err());}
}

pub const ROLES:[&str;4]=["body-paint","wheelhouse","rubber","rim-metal"];
pub const ID:&str="A02.car.01/nominal-rectangular";
pub struct Wheel{pub id:String,pub center:V,pub tire:Mesh,pub rim:Mesh}
fn orient(mut mesh:Mesh)->Result<Mesh,&'static str>{
 if volume(&mesh)<0.{for t in &mut mesh.triangles{t.swap(1,2);}}
 validate_closed(&mesh)?;Ok(mesh)
}
pub fn wheels(dim:[f64;18])->Result<Vec<Wheel>,&'static str>{
 if dim!=DIMENSIONS{return Err("unsupported wheel tuple");}
 let [_,width,_,wb,_,_,ft,rt,r,tw,_,bore,shoulder,tread,rim,n,margin,_]=dim;
 let n=n as usize;let half=tw/2.;let profile=[[-half,bore],[-half,shoulder],[-tread,r],[tread,r],[half,shoulder],[half,bore]];
 let mut all=Vec::new();
 for (axle,track,z) in [("front",ft,wb/2.),("rear",rt,-wb/2.)]{
  for (side,sign) in [("right",-1.),("left",1.)]{
   let center=[sign*track/2.,r,z];let point=|a:f64,rad:f64,j:usize|{let theta=std::f64::consts::TAU*j as f64/n as f64;add(center,[a,rad*theta.cos(),rad*theta.sin()])};
   let mut tv=Vec::new();for [a,rad] in profile{for j in 0..n{tv.push(point(a,rad,j));}}
   let mut tt=Vec::new();for i in 0..6{for j in 0..n{let a=i*n+j;let b=i*n+(j+1)%n;let c=((i+1)%6)*n+j;let d=((i+1)%6)*n+(j+1)%n;tt.extend([[a,b,d],[a,d,c]]);}}
   let tire=orient(Mesh{vertices:tv,triangles:tt})?;
   let mut rv=Vec::new();for a in [-rim,rim]{for j in 0..n{rv.push(point(a,bore,j));}}
   rv.extend([add(center,[-rim,0.,0.]),add(center,[rim,0.,0.])]);
   let mut tr=Vec::new();for j in 0..n{let k=(j+1)%n;tr.extend([[j,k,n+k],[j,n+k,n+j],[2*n,k,j],[2*n+1,n+j,n+k]]);}
   let rim_mesh=orient(Mesh{vertices:rv,triangles:tr})?;
   // The rim perimeter and bore have the same polygonal angular phase.
   // Rim axial interval lies strictly inside the tire's bore interval.
   if !(rim<half&&bore<shoulder&&shoulder<r&&tread<half&&center[0].abs()+half<=width/2.){return Err("wheel profile clearance");}
   for j in 0..n{for (k,a) in [-rim,rim].into_iter().enumerate(){
    let p=rim_mesh.vertices[k*n+j];let lo=tire.vertices[j];let hi=tire.vertices[5*n+j];let expected=add(lo,mul(sub(hi,lo),(a+half)/(2.*half)));
    if norm(sub(p,expected))>E{return Err("rim bore phase");}
   }}
   let (lo,hi)=ocp_geometry_fixtures::bounds(&tire)?;
   if lo[1].abs()>E||(hi[1]-2.*r).abs()>E||(lo[2]-(z-r)).abs()>E||(hi[2]-(z+r)).abs()>E{return Err("tire ground/envelope");}
   // A whole-wheel AABB lies inside the excluded cutout, with the specified
   // inward/up/longitudinal clearance; outboard/lower limits extend past body.
   let inner=track/2.-half-margin;if (lo[0].abs().min(hi[0].abs())-inner-margin).abs()>E{return Err("wheelhouse inward margin");}
   if tire.vertices.iter().any(|v|v[1]< -E||v[1]>2.*r+E||v[2]<z-r-E||v[2]>z+r+E){return Err("wheel vertex envelope");}
   all.push(Wheel{id:format!("rolling/{axle}/{side}"),center,tire,rim:rim_mesh});
  }
 }
 Ok(all)
}
pub fn streams(root:u64)->[u64;3]{["geometry","materials","wear"].map(|d|ocp_geometry_fixtures::seed_v1(root,d,ID))}
/// Separate render chart for each body triangle. On wheel sidewalls and bore
/// use angular U and meridian/axial V; rim end caps use planar YZ metres.
/// The angular seam is duplicated in render vertices, not logical topology.
fn triangle_render(mesh:&Mesh,faces:&[[usize;3]],wheel:Option<(V,bool)>)->Result<crate::Render,&'static str>{
 let mut out=crate::Render{positions:vec![],normals:vec![],uv:vec![],indices:vec![]};
 for t in faces{
  let p=t.map(|i|mesh.vertices[i]);let n=cross(sub(p[1],p[0]),sub(p[2],p[0]));let l=norm(n);if l<=1e-10{return Err("degenerate render face");}let unit=mul(n,1./l);
  let uv:[[f64;2];3]=if let Some((center,rim))=wheel{
   if rim&&unit[0].abs()>0.99999{p.map(|v|[v[1]-center[1],v[2]-center[2]])}
   else{let mut u=p.map(|v|((v[2]-center[2]).atan2(v[1]-center[1])/std::f64::consts::TAU).rem_euclid(1.));
    if u.iter().copied().fold(f64::NEG_INFINITY,f64::max)-u.iter().copied().fold(f64::INFINITY,f64::min)>0.5{for x in &mut u{if *x<0.5{*x+=1.;}}}
    std::array::from_fn(|i|{let v=p[i];let rad=(v[1]-center[1]).hypot(v[2]-center[2]);[u[i],if rim{v[0]-center[0]}else{let a=v[0]-center[0];let half=DIMENSIONS[9]/2.;let bore=DIMENSIONS[11];let shoulder=DIMENSIONS[12];let tread=DIMENSIONS[13];let r=DIMENSIONS[8];
     // Piecewise meridian arc length; bore strip uses its axial phase.
     if rad<=bore+E {if (a.abs()-half).abs()<E {if a<0.{0.}else{2.*(shoulder-bore)+2.*(half-tread).hypot(r-shoulder)+2.*tread}}else{a+half}}
     else if a<0.&&rad<=shoulder+E{rad-bore}
     else if a<0.&&a< -tread+E{shoulder-bore+(a+half).hypot(rad-shoulder)}
     else if rad>=r-E{shoulder-bore+(half-tread).hypot(r-shoulder)+a+tread}
     else if a>0.&&a<half-E{shoulder-bore+(half-tread).hypot(r-shoulder)+2.*tread+(a-tread).hypot(rad-r)}
     else{shoulder-bore+2.*(half-tread).hypot(r-shoulder)+2.*tread+shoulder-rad}
    }]})
   }
  }else{
   let a=(0..3).max_by(|a,b|unit[*a].abs().total_cmp(&unit[*b].abs())).unwrap();p.map(|v|match a{0=>[v[2],v[1]],1=>[v[0],v[2]],_=>[v[0],v[1]]})
  };
  for i in 0..3{let index=u16::try_from(out.positions.len()).map_err(|_|"render index overflow")?;out.positions.push(p[i].map(|x|x as f32));out.normals.push(unit.map(|x|x as f32));out.uv.push(uv[i].map(|x|x as f32));out.indices.push(index);}
 }
 Ok(out)
}
pub fn export(b:&Body,w:&[Wheel],root:u64)->Result<(Vec<u8>,usize,usize),&'static str>{
 let mut objects=Vec::new();
 let mut body_prims=Vec::new();for role in 0..2{let faces:Vec<_>=b.mesh.triangles.iter().zip(&b.roles).filter_map(|(t,r)|(*r==role).then_some(*t)).collect();body_prims.push((role,triangle_render(&b.mesh,&faces,None)?));}
 objects.push(("body/shell".to_string(),body_prims));
 for x in w{
  // Clearance check against actual clipped body cutouts: every wheel vertex
  // fits its single cutout, so convex tire/rim faces cannot enter retained cells.
  let cut=b.clearance.iter().find(|c|(0..3).all(|i|x.center[i]>=c.min[i]-E&&x.center[i]<=c.max[i]+E)).ok_or("missing wheelhouse")?;
  for m in [&x.tire,&x.rim]{if m.vertices.iter().any(|v|(0..3).any(|i|v[i]<cut.min[i]-E||v[i]>cut.max[i]+E)){return Err("wheel outside clearance box");}}
  objects.push((format!("{}/tire",x.id),vec![(2,triangle_render(&x.tire,&x.tire.triangles,Some((x.center,false)))?)]));
  objects.push((format!("{}/rim",x.id),vec![(3,triangle_render(&x.rim,&x.rim.triangles,Some((x.center,true)))?)]));
 }
 let mut bin=Vec::new();let(mut views,mut accessors,mut nodes,mut meshes)=(Vec::new(),Vec::new(),Vec::new(),Vec::new());let(mut nv,mut np)=(0,0);
 for(i,(name,parts))in objects.into_iter().enumerate(){let mut primitives=Vec::new();
  for(k,r)in parts{let a=accessors.len();let count=r.positions.len();nv+=count;np+=1;
   for(kind,values)in [("VEC3",r.positions.iter().flatten().copied().collect::<Vec<_>>()),("VEC3",r.normals.iter().flatten().copied().collect()),("VEC2",r.uv.iter().flatten().copied().collect())]{
    while bin.len()%4!=0{bin.push(0);}let offset=bin.len();for x in &values{bin.extend(x.to_le_bytes());}let v=views.len();views.push(format!(r#"{{"buffer":0,"byteOffset":{offset},"byteLength":{},"target":34962}}"#,bin.len()-offset));
    let range=if v==a{let lo:[f32;3]=std::array::from_fn(|k|r.positions.iter().map(|v|v[k]).fold(f32::INFINITY,f32::min));let hi:[f32;3]=std::array::from_fn(|k|r.positions.iter().map(|v|v[k]).fold(f32::NEG_INFINITY,f32::max));format!(r#","min":{lo:?},"max":{hi:?}"#)}else{String::new()};
    accessors.push(format!(r#"{{"bufferView":{v},"componentType":5126,"count":{count},"type":"{kind}"{range}}}"#));
   }
   while bin.len()%4!=0{bin.push(0);}let offset=bin.len();for x in &r.indices{bin.extend(x.to_le_bytes());}let v=views.len();views.push(format!(r#"{{"buffer":0,"byteOffset":{offset},"byteLength":{},"target":34963}}"#,bin.len()-offset));
   accessors.push(format!(r#"{{"bufferView":{v},"componentType":5123,"count":{},"type":"SCALAR","min":[0],"max":[{}]}}"#,r.indices.len(),count-1));
   primitives.push(format!(r#"{{"attributes":{{"POSITION":{a},"NORMAL":{},"TEXCOORD_0":{}}},"indices":{},"material":{k}}}"#,a+1,a+2,a+3));
  }
  nodes.push(format!(r#"{{"name":"{name}","mesh":{i}}}"#));meshes.push(format!(r#"{{"name":"{name}","primitives":[{}]}}"#,primitives.join(",")));
 }
 let ids=(0..nodes.len()).map(|i|i.to_string()).collect::<Vec<_>>().join(",");
 let tone=0.85+((streams(root)[1]>>56) as f64/255.)*0.15;
 let colors=[[0.23,0.29,0.34],[0.055,0.06,0.065],[0.035,0.035,0.035],[0.48,0.49,0.51]];
 let materials=ROLES.iter().zip(colors).enumerate().map(|(i,(name,c))|{let color=[c[0]*tone,c[1]*tone,c[2]*tone,1.];let metal=if i==0{0.35}else if i==3{0.8}else{0.};let rough=if i==0{0.35}else if i==3{0.4}else{0.85};format!(r#"{{"name":"{name}","pbrMetallicRoughness":{{"baseColorFactor":{color:?},"metallicFactor":{metal},"roughnessFactor":{rough}}}}}"#)}).collect::<Vec<_>>();
 let mut json=format!(r#"{{"asset":{{"version":"2.0","generator":"OCP sedan-v1"}},"scene":0,"scenes":[{{"nodes":[{ids}]}}],"nodes":[{}],"meshes":[{}],"materials":[{}],"buffers":[{{"byteLength":{}}}],"bufferViews":[{}],"accessors":[{}],"extras":{{"type_id":"A02.car.01","variant":"nominal-rectangular","root_seed":"{root}"}}}}"#,nodes.join(","),meshes.join(","),materials.join(","),bin.len(),views.join(","),accessors.join(",")).into_bytes();
 while json.len()%4!=0{json.push(b' ');}while bin.len()%4!=0{bin.push(0);}let mut out=Vec::new();out.extend(b"glTF");out.extend(2u32.to_le_bytes());out.extend(((28+json.len()+bin.len())as u32).to_le_bytes());out.extend((json.len()as u32).to_le_bytes());out.extend(b"JSON");out.extend(json);out.extend((bin.len()as u32).to_le_bytes());out.extend(b"BIN\0");out.extend(bin);Ok((out,nv,np))
}
#[cfg(test)]
mod wheel_tests{
 use super::*;
 #[test]fn wheels_closed(){let w=wheels(DIMENSIONS).unwrap();assert_eq!(w.len(),4);for x in w{assert_eq!((x.tire.vertices.len(),x.tire.triangles.len(),x.rim.vertices.len(),x.rim.triangles.len()),(288,576,98,192));}}
 #[test]fn full_export(){let b=body(DIMENSIONS,STATIONS).unwrap();let w=wheels(DIMENSIONS).unwrap();let a=export(&b,&w,42).unwrap();assert_eq!(&a.0[..4],b"glTF");assert_eq!((a.1,a.2),(13788,10));assert_eq!(a,export(&b,&w,42).unwrap());assert_ne!(a,export(&b,&w,43).unwrap());}
}
