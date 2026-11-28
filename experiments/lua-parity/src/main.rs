//! T05 isolated candidate probe, not a production sandbox.
use mlua::{Lua, LuaOptions, StdLib, HookTriggers, VmState, Error, Result};
use std::sync::atomic::{AtomicUsize,Ordering};
#[path="../../lua-contract/vectors.rs"]
mod vectors;

fn evaluate(source:&str,input:i64)->Result<i64>{
    if source.len()>4096{return Err(Error::RuntimeError("source budget".into()));}
    let lua=Lua::new_with(StdLib::NONE,LuaOptions::default())?;
    // Only the input and one bounded host function are visible.
    // No fallback metatable, standard libraries, protected calls, or loaders.
    let env=lua.create_table()?;
    env.set("input",input)?;
    env.set("emit",lua.create_function(|_,value:i64|{
        if !(-1000..=1000).contains(&value){return Err(Error::RuntimeError("event range".into()));}
        Ok(value)
    })?)?;
    lua.set_memory_limit(lua.used_memory()+256*1024)?;
    let remaining=AtomicUsize::new(100);
    lua.set_hook(HookTriggers::new().every_nth_instruction(100),move|_,_|{
        if remaining.fetch_update(Ordering::Relaxed,Ordering::Relaxed,|n|n.checked_sub(1)).is_err(){
            Err(Error::RuntimeError("instruction budget".into()))
        }else{Ok(VmState::Continue)}
    })?;
    lua.load(source).set_environment(env).eval::<i64>()
}

fn main()->Result<()>{
    assert_eq!(evaluate(vectors::BEHAVIOR,21)?,43);
    assert_eq!(evaluate("return (io == nil and os == nil and require == nil and load == nil and debug == nil and pcall == nil) and 1 or 0",0)?,1);
    assert!(evaluate("return os.execute('true')",0).is_err());
    assert!(evaluate("return emit(1001)",0).is_err());
    assert!(evaluate("return )",0).is_err());
    assert!(evaluate("return nil+1",0).is_err());
    let err=evaluate("while true do end",0).unwrap_err().to_string();
    assert!(err.contains("instruction budget"),"{err}");
    let err=evaluate("local t={} for i=1,100000 do t[i]={i,i,i,i} end return 0",0).unwrap_err().to_string();
    assert!(err.to_lowercase().contains("memory") || err.contains("instruction budget"),"{err}");
    // Exponential string growth reaches allocation ceiling in far fewer instructions.
    let err=evaluate("local s=\'x\' for i=1,24 do s=s..s end return 0",0).unwrap_err();
    assert!(matches!(err,Error::MemoryError(_)),"expected independent memory rejection, got {err}");
    println!("OCP_LUA_MEMORY_LIMIT_PASSED");
    assert_eq!(evaluate(vectors::BEHAVIOR,21)?,43);
    for &(source,want) in vectors::VECTORS { assert_eq!(evaluate(source,21)?,want,"{source}"); }
    println!("OCP_LUA_SUBSET_VECTORS_PASSED");
    println!("OCP_LUA_NATIVE_PROBE_PASSED result=43");
    Ok(())
}
