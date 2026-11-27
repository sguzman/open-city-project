mod scene;
use std::{env,fs,io::{self,BufRead,Write}};
fn main()->Result<(),Box<dyn std::error::Error>>{
    let path=env::args().nth(1).ok_or("scene path required")?;
    let mut current=scene::parse(&fs::read_to_string(&path)?)?;
    println!("STATE {} {:?}",current.x_mm,current.color);
    io::stdout().flush()?;
    for line in io::stdin().lock().lines(){
        if line?=="quit"{break;}
        match fs::read_to_string(&path){
            Ok(text)=>match scene::reload(&mut current,&text){
                Ok(())=>println!("RELOADED {} {:?}",current.x_mm,current.color),
                Err(e)=>println!("REJECTED {e}; retained {} {:?}",current.x_mm,current.color),
            },
            Err(e)=>println!("REJECTED {e}; retained {} {:?}",current.x_mm,current.color),
        }
        io::stdout().flush()?;
    }
    Ok(())
}
