//! Bounded static swept-point queries for the archived box proxies.
//! No character volume, sliding, dynamics, or production physics API.
use bevy::prelude::*;

#[derive(Debug)]
pub(crate) struct BoxProxy {
    pub asset: usize,
    pub id: String,
    pub min: Vec3,
    pub max: Vec3,
}
impl BoxProxy {
    // Closed slab intersection, in segment fraction [0,1]. Start inside => 0.
    pub(crate) fn hit(&self, start: Vec3, end: Vec3) -> Option<f32> {
        assert!(start.is_finite() && end.is_finite());
        let delta = end - start;
        assert!(delta.is_finite());
        let (mut enter, mut leave) = (0.0_f32, 1.0_f32);
        for axis in 0..3 {
            if delta[axis] == 0.0 {
                if start[axis] < self.min[axis] || start[axis] > self.max[axis] {
                    return None;
                }
            } else {
                let a = (self.min[axis] - start[axis]) / delta[axis];
                let b = (self.max[axis] - start[axis]) / delta[axis];
                enter = enter.max(a.min(b));
                leave = leave.min(a.max(b));
                if enter > leave { return None; }
            }
        }
        Some(enter)
    }
}

fn first_hit(boxes: &[BoxProxy], start: Vec3, end: Vec3) -> Option<(&BoxProxy, f32)> {
    // Stable order for equal fractions; source records are sorted by asset/ID.
    boxes.iter().filter_map(|b| b.hit(start, end).map(|t| (b, t)))
        .min_by(|a, b| a.1.total_cmp(&b.1).then(a.0.asset.cmp(&b.0.asset)).then(a.0.id.cmp(&b.0.id)))
}

pub(crate) fn verify(boxes: &[BoxProxy]) {
    assert_eq!(boxes.len(), 13);
    for (asset, count) in [(1,10), (2,2), (3,1)] {
        assert_eq!(boxes.iter().filter(|b| b.asset == asset).count(), count);
    }
    for b in boxes {
        assert!(b.min.is_finite() && b.max.is_finite() && b.min.cmplt(b.max).all());
        let mid = (b.min + b.max) * 0.5;
        for axis in [Vec3::X, Vec3::Y, Vec3::Z] {
            let half = (b.max - b.min).dot(axis) * 0.5;
            let start = mid - axis * (half + 1.0);
            let end = mid + axis * (half + 1.0);
            let t = b.hit(start, end).expect("box crossing missed");
            assert!((t - 1.0 / (2.0 * (half + 1.0))).abs() < 1e-5);
            assert_eq!(b.hit(mid, mid), Some(0.0));
            assert_eq!(b.hit(end, end), None);
        }
    }
    let local = |i: usize, p: Vec3| crate::lab::placement(i) + Vec3::new(-p.x,p.y,-p.z);
    let sweep = |i, a, b| first_hit(boxes, local(i,a), local(i,b));
    // Bench underside remains open, but the continuous seat proxy is solid.
    assert!(sweep(1, Vec3::new(0.,0.15,-1.), Vec3::new(0.,0.15,1.)).is_none());
    let seat = sweep(1, Vec3::new(0.,0.7,0.), Vec3::new(0.,0.15,0.)).expect("seat missed");
    assert_eq!(seat.0.asset, 1);
    assert!((local(1,Vec3::new(0.,0.7,0.)).lerp(local(1,Vec3::new(0.,0.15,0.)),seat.1).y - 0.45).abs() < 1e-4);
    // Closed storefront frontage blocks crossing; sedan is stationary envelope.
    let front = sweep(2,Vec3::new(0.,1.,1.),Vec3::new(0.,1.,-1.)).expect("frontage missed");
    assert_eq!(front.0.asset,2);
    assert!((front.1 - 0.5).abs() < 1e-5);
    let car = sweep(3,Vec3::new(2.,0.7,0.),Vec3::ZERO + Vec3::Y*0.7).expect("sedan missed");
    assert_eq!(car.0.asset,3);
    assert!((car.1 - (2.0-0.91)/2.0).abs() < 1e-5);
    assert!(sweep(3,Vec3::new(2.,2.,0.),Vec3::new(-2.,2.,0.)).is_none());
    verify_volumes(boxes);
    info!("OCP_STATIC_BOX_QUERIES_VERIFIED boxes=13 assets=3 clearance_excluded=4");
}

fn verify_volumes(boxes:&[BoxProxy]){
    let sweep=|i:usize,a:Vec3,b:Vec3,h:Vec3|{
        let w=|p:Vec3|crate::lab::placement(i)+Vec3::new(-p.x,p.y,-p.z);
        boxes.iter().filter(|b|b.asset==i).filter_map(|proxy|{
            let expanded=BoxProxy{asset:proxy.asset,id:proxy.id.clone(),min:proxy.min-h,max:proxy.max+h};
            expanded.hit(w(a),w(b))
        }).min_by(f32::total_cmp)
    };
    let body=Vec3::new(0.25,0.9,0.2);
    // The small test box passes below the bench; the upright body cannot.
    assert!(sweep(1,Vec3::new(0.,0.15,-1.),Vec3::new(0.,0.15,1.),Vec3::splat(0.1)).is_none());
    assert!(sweep(1,Vec3::new(0.,0.9,-1.),Vec3::new(0.,0.9,1.),body).is_some());
    let t=sweep(2,Vec3::new(0.,0.9,2.),Vec3::new(0.,0.9,-2.),body).unwrap();
    assert!((t-0.45).abs()<1e-5);
    let t=sweep(3,Vec3::new(2.,0.9,0.),Vec3::new(0.,0.9,0.),body).unwrap();
    assert!((t-0.42).abs()<1e-5);
    assert!(sweep(3,Vec3::new(1.05,0.9,-3.),Vec3::new(1.05,0.9,3.),Vec3::ZERO).is_none());
    assert!(sweep(3,Vec3::new(1.05,0.9,-3.),Vec3::new(1.05,0.9,3.),body).is_some());
    assert!(sweep(3,Vec3::new(1.3,0.9,-3.),Vec3::new(1.3,0.9,3.),body).is_none());
    info!("OCP_VOLUME_BOX_QUERIES_VERIFIED boxes=13 assets=3");
}

#[cfg(test)]
mod tests {
    use super::*;
    fn proxy(id: &str, x: f32) -> BoxProxy {
        BoxProxy {asset:1,id:id.into(),min:Vec3::new(x,0.,0.),max:Vec3::new(x+1.,1.,1.)}
    }
    #[test]
    fn closed_segment_boundaries() {
        let b = proxy("a",0.);
        assert_eq!(b.hit(Vec3::new(-1.,0.5,0.5),Vec3::new(2.,0.5,0.5)),Some(1./3.));
        assert_eq!(b.hit(Vec3::new(2.,0.5,0.5),Vec3::new(-1.,0.5,0.5)),Some(1./3.));
        assert_eq!(b.hit(Vec3::new(-1.,1.,0.5),Vec3::new(0.,1.,0.5)),Some(1.));
        assert_eq!(b.hit(Vec3::new(-1.,1.01,0.5),Vec3::new(2.,1.01,0.5)),None);
        assert_eq!(b.hit(Vec3::splat(0.5),Vec3::splat(0.5)),Some(0.));
        assert_eq!(b.hit(Vec3::splat(-1.),Vec3::splat(-1.)),None);
        assert_eq!(b.hit(Vec3::new(-2.,0.5,0.5),Vec3::new(-1.,0.5,0.5)),None);
    }
    #[test]
    fn nearest_and_stable_tie() {
        let boxes = [proxy("far",2.),proxy("z",0.),proxy("a",0.)];
        let (b,t) = first_hit(&boxes,Vec3::new(-1.,0.5,0.5),Vec3::new(3.,0.5,0.5)).unwrap();
        assert_eq!(b.id,"a");
        assert_eq!(t,0.25);
    }
}
