use std::{env,fs,io};
fn main()->io::Result<()> {
    let out=env::args_os().nth(1).ok_or_else(||io::Error::new(io::ErrorKind::InvalidInput,"output path required"))?;
    fs::write(out,ocp_geometry_fixtures::directional_glb())
}
