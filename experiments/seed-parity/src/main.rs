//! Standalone parity probe; same source module as geometry fixture.
#[path = "../../geometry-fixtures/src/lib.rs"]
#[allow(dead_code)]
mod geometry;
#[unsafe(no_mangle)]
pub extern "C" fn seed_vector(index: u32) -> u64 {
    match index {
        0 => geometry::seed_v1(42,"geometry","cube"),
        1 => geometry::seed_v1(42,"material","cube"),
        2 => geometry::seed_v1(0,"",""),
        _ => 0,
    }
}
#[cfg(not(target_arch="wasm32"))]
fn main() {
    for i in 0..3 { println!("{:016x}",seed_vector(i)); }
}
