//! Bounded host callback and resource parity probe, not production sandbox.
use lunita::{Callback, CallbackReturn, Closure, Executor, Fuel, LimitError, Limits, Lua};
use std::{cell::Cell,rc::Rc};
#[path="../../lua-contract/vectors.rs"]
mod vectors;

fn stage(source:&str,input:i64,fuel_budget:i32,memory:usize)->Result<(i64,Option<i64>),String>{
    if source.len()>4096{return Err("source budget".into());}
    let mut lua=Lua::with_hash_seed(42); // fixed test seed only
    lua.set_limits(Limits{memory:Some(memory),string_len:Some(16<<20)});
    let calls=Rc::new(Cell::new(None::<i64>));
    let counter=calls.clone();
    let executor=lua.try_enter(|ctx|{
        ctx.set_global("input",input)?;
        let emit=Callback::from_fn(&ctx,move|ctx,_,mut stack|{
            let value:i64=stack.consume(ctx)?;
            if !(-1000..=1000).contains(&value) || counter.get().is_some() {
                return Err(std::io::Error::other("event range or count").into());
            }
            counter.set(Some(value));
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

// No host state is exposed to the VM; the staged event becomes visible only on success.
fn run(source:&str,input:i64,fuel_budget:i32,memory:usize)->Result<(i64,u32),String>{
    stage(source,input,fuel_budget,memory).map(|(value,event)|(value,u32::from(event.is_some())))
}
/// Experimental transaction adapter; commits one bounded event only on success.
pub fn apply(state:&mut i64,source:&str,fuel_budget:i32)->Result<i64,String>{
    let (result,event)=stage(source,*state,fuel_budget,2<<20)?;
    if let Some(value)=event{*state=value;}
    Ok(result)
}
fn transaction_probe()->bool {
    let mut state=21;
    if apply(&mut state,"return emit(input*2+1)",10000)!=Ok(43)||state!=43{return false;}
    if apply(&mut state,"emit(5); return nil+1",10000).is_ok()||state!=43{return false;}
    if apply(&mut state,"emit(7); while true do end",10000)!=Err("fuel exhausted".into())||state!=43{return false;}
    if apply(&mut state,"emit(9); local s='x' for i=1,24 do s=s..s end return 0",100000000)!=Err("memory limit".into())||state!=43{return false;}
    if apply(&mut state,"emit(2); return emit(3)",10000).is_ok()||state!=43{return false;}
    if apply(&mut state,"return 99",10000)!=Ok(99)||state!=43{return false;}
    if apply(&mut state,"return emit(input+1)",10000)!=Ok(44)||state!=44{return false;}
    true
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
    if transaction_probe(){flags|=256;}
    flags
}
#[cfg(test)]
mod tests {
    #[test] fn candidate_probe(){assert_eq!(super::probe(),511);}
}
