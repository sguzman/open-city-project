pub(crate) fn draw(root: u64, domain: &str, id: &str, purpose: &str, index: u32, bound: u64) -> Result<u64,&'static str> {
    if bound == 0 { return Err("zero bound"); }
    let threshold = bound.wrapping_neg() % bound;
    for attempt in 0..64 {
        let key = format!("{id}/{purpose}/{index}/{attempt}");
        let v = super::geometry::seed_v1(root,domain,&key);
        if v >= threshold { return Ok(v % bound); }
    }
    Err("draw budget exhausted")
}

