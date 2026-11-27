//! T04 strict, deliberately small text fixture format; not a general YAML parser.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct SceneData { pub x_mm: i32, pub color: [u8;3] }
pub fn parse(input:&str)->Result<SceneData,&'static str> {
    let mut lines=input.lines();
    if lines.next()!=Some("ocp-scene-v1") {return Err("invalid version");}
    let x=lines.next().and_then(|s|s.strip_prefix("x_mm=")).ok_or("missing x_mm")?
        .parse::<i32>().map_err(|_|"invalid x_mm")?;
    if !(-3000..=3000).contains(&x) {return Err("x_mm out of bounds");}
    let rgb=lines.next().and_then(|s|s.strip_prefix("rgb=")).ok_or("missing rgb")?;
    let channels:Vec<_>=rgb.split(',').map(str::parse::<u8>).collect::<Result<_,_>>().map_err(|_|"invalid rgb")?;
    let color=channels.try_into().map_err(|_|"invalid rgb count")?;
    if lines.next().is_some(){return Err("unexpected field");}
    Ok(SceneData{x_mm:x,color})
}
pub fn reload(current:&mut SceneData,input:&str)->Result<(),&'static str>{
    let next=parse(input)?; *current=next; Ok(())
}
#[cfg(test)]
mod tests{
    use super::*;
    const A:&str="ocp-scene-v1\nx_mm=0\nrgb=64,128,192\n";
    const B:&str="ocp-scene-v1\nx_mm=1500\nrgb=192,64,32\n";
    #[test]fn change_and_retain(){let mut d=parse(A).unwrap();reload(&mut d,B).unwrap();assert_eq!(d,SceneData{x_mm:1500,color:[192,64,32]});let saved=d;assert!(reload(&mut d,"ocp-scene-v1\nx_mm=9000\nrgb=0,0,0").is_err());assert_eq!(d,saved);}
    #[test]fn reject_bad_fields(){for s in ["","ocp-scene-v1\nx_mm=NaN\nrgb=1,2,3","ocp-scene-v1\nx_mm=0\nrgb=256,2,3","ocp-scene-v1\nx_mm=0\nrgb=1,2","ocp-scene-v1\nx_mm=0\nrgb=1,2,3\nextra=1"]{assert!(parse(s).is_err());}}
}
