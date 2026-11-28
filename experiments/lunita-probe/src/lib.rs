//! First pure-Rust Lua portability probe; not the final host API.
use lunita::{Closure, Executor, Fuel, Limits, Lua};

fn run(source: &str, fuel_budget:i32)->Result<i64,String>{
    let mut lua=Lua::with_hash_seed(42); // fixed test seed only
    lua.set_limits(Limits{memory:Some(2<<20),string_len:Some(1<<20)});
    let executor=lua.try_enter(|ctx|{
        let closure=Closure::load(ctx,Some("fixture"),source.as_bytes())?;
        Ok(ctx.stash(Executor::start(ctx,closure.into(),())))
    }).map_err(|e|e.to_string())?;
    let mut fuel=Fuel::with(fuel_budget);
    let done=lua.enter(|ctx|ctx.fetch(&executor).step(ctx,&mut fuel)).map_err(|e|format!("{e:?}"))?;
    if !done{return Err("fuel exhausted".into());}
    lua.try_enter(|ctx|{
        ctx.fetch(&executor).take_result::<i64>(ctx).expect("completed executor")
    }).map_err(|e|e.to_string())
}

#[unsafe(no_mangle)]
pub extern "C" fn probe()->u32 {
    let mut flags=0;
    if run("local input=21; local function emit(v) return v end; return emit(input*2+1)",10000)==Ok(43){flags|=1;}
    if run("return (io == nil and os == nil and require == nil and load == nil and debug == nil and pcall == nil) and 1 or 0",10000)==Ok(1){flags|=2;}
    if run("while true do end",10000)==Err("fuel exhausted".into()){flags|=4;}
    if run("return )",10000).is_err() && run("return nil+1",10000).is_err(){flags|=8;}
    flags
}
#[cfg(test)]
mod tests {
    #[test] fn candidate_probe(){assert_eq!(super::probe(),15);}
}
