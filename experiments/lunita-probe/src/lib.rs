//! Bounded host callback and resource parity probe, not production sandbox.
use lunita::{Callback, CallbackReturn, Closure, Executor, Fuel, LimitError, Limits, Lua};
use std::{cell::Cell,rc::Rc};
#[path="../../lua-contract/vectors.rs"]
mod vectors;

fn run(source:&str,input:i64,fuel_budget:i32,memory:usize)->Result<(i64,u32),String>{
    if source.len()>4096{return Err("source budget".into());}
    let mut lua=Lua::with_hash_seed(42); // fixed test seed only
    lua.set_limits(Limits{memory:Some(memory),string_len:Some(16<<20)});
    let calls=Rc::new(Cell::new(0u32));
    let counter=calls.clone();
    let executor=lua.try_enter(|ctx|{
        ctx.set_global("input",input)?;
        let emit=Callback::from_fn(&ctx,move|ctx,_,mut stack|{
            let value:i64=stack.consume(ctx)?;
            if !(-1000..=1000).contains(&value) || counter.get()>=1 {
                return Err(std::io::Error::other("event range or count").into());
            }
            counter.set(counter.get()+1);
            stack.replace(ctx,value);
            Ok(CallbackReturn::Return)
        });
        ctx.set_global("emit",emit)?;
        let closure=Closure::load(ctx,Some("fixture"),source.as_bytes())?;
        Ok(ctx.stash(Executor::start(ctx,closure.into(),())))
    }).map_err(|e|e.to_string())?;
    let mut fuel=Fuel::with(fuel_budget);
    let done=lua.enter(|ctx|ctx.fetch(&executor).step(ctx,&mut fuel)).map_err(|e|format!("{e:?}"))?;
    if !done{return Err("fuel exhausted".into());}
    let result=lua.enter(|ctx|{
        match ctx.fetch(&executor).take_result::<i64>(ctx).expect("completed executor"){
            Ok(value)=>Ok(value),
            Err(e)=>if e.limit_error()==Some(LimitError::Memory){Err("memory limit".into())}else{Err(e.to_string())},
        }
    });
    result.map(|v|(v,calls.get()))
}

#[unsafe(no_mangle)]
pub extern "C" fn probe()->u32 {
    let mut flags=0;
    let normal=|s|run(s,21,10000,2<<20);
    if normal(vectors::BEHAVIOR)==Ok((43,1)){flags|=1;}
    if normal("return (io == nil and os == nil and require == nil and load == nil and debug == nil and pcall == nil) and 1 or 0")==Ok((1,0)){flags|=2;}
    if normal("while true do end")==Err("fuel exhausted".into()){flags|=4;}
    if normal("return )").is_err() && normal("return nil+1").is_err(){flags|=8;}
    if normal("return emit(1001)").is_err() && normal("emit(1); return emit(2)").is_err(){flags|=16;}
    if run("local s='x' for i=1,24 do s=s..s end return 0",21,100000000,2<<20)==Err("memory limit".into()){flags|=32;}
    if normal(vectors::BEHAVIOR)==Ok((43,1)){flags|=64;}
    if vectors::VECTORS.iter().all(|&(s,want)|normal(s)==Ok((want,0))){flags|=128;}
    flags
}
#[cfg(test)]
mod tests {
    #[test] fn candidate_probe(){assert_eq!(super::probe(),255);}
}
