//! T05 experimental ECS transaction, no production gameplay or user scripts.
use bevy::prelude::*;
#[derive(Component)]pub struct LuaFixture;
#[derive(Resource,Default)]pub struct LuaState{phase:usize}
impl LuaState{pub fn complete(&self)->bool{self.phase==STEPS.len()}}
struct Step{source:&'static str,fuel:i32,result:Option<i64>,state:i64,error:Option<&'static str>}
const STEPS:[Step;9]=[
 Step{source:"return emit(input*2+1)",fuel:10000,result:Some(43),state:43,error:None},
 Step{source:"emit(5); return nil+1",fuel:10000,result:None,state:43,error:None},
 Step{source:"emit(7); while true do end",fuel:10000,result:None,state:43,error:Some("fuel exhausted")},
 Step{source:"emit(9); local s='x' for i=1,24 do s=s..s end return 0",fuel:100000000,result:None,state:43,error:Some("memory limit")},
 Step{source:"emit(2); return emit(3)",fuel:10000,result:None,state:43,error:None},
 Step{source:"return emit(1001)",fuel:10000,result:None,state:43,error:None},
 Step{source:"return )",fuel:10000,result:None,state:43,error:None},
 Step{source:"return 99",fuel:10000,result:Some(99),state:43,error:None},
 Step{source:"return emit(input+1)",fuel:10000,result:Some(44),state:44,error:None},
];
#[derive(Component)]pub struct ScriptValue(i64);
pub fn setup(mut commands:Commands){
 let flags=ocp_lunita_probe::probe();
 assert_eq!(flags,511,"OCP_LUA_PARITY_FAILED");
 info!("OCP_LUA_PARITY_VERIFIED flags=511");
 commands.spawn((LuaFixture,Name::new("experimental/lua-transaction"),ScriptValue(21),Transform::from_xyz(0.021,0.,0.)));
}
fn transaction(value:&mut ScriptValue,transform:&mut Transform,step:&Step){
 let old=value.0;let before=*transform;
 let mut staged=old;
 let result=ocp_lunita_probe::apply(&mut staged,step.source,step.fuel);
 match (step.result,result){
  (Some(want),Ok(got))=>{assert_eq!(got,want);assert_eq!(staged,step.state);value.0=staged;transform.translation.x=staged as f32/1000.;}
  (None,Err(error))=>{if let Some(want)=step.error{assert_eq!(error,want);}assert_eq!(staged,old);}
  (want,got)=>panic!("OCP_LUA_TRANSACTION_FAILED expected={want:?} got={got:?}"),
 }
 assert_eq!(value.0,step.state);
 assert!((transform.translation.x-step.state as f32/1000.).abs()<1e-6);
 if step.result.is_none(){assert_eq!(*transform,before);}
}
pub fn drive(mut state:ResMut<LuaState>,mut fixture:Query<(&mut ScriptValue,&mut Transform),With<LuaFixture>>){
 if state.complete(){return;}
 let Ok((mut value,mut transform))=fixture.single_mut()else{return;};
 let step=&STEPS[state.phase];transaction(&mut value,&mut transform,step);
 info!("OCP_LUA_TRANSACTION phase={} outcome={} state={} x_mm={}",state.phase,if step.result.is_some(){"success"}else{"rollback"},value.0,(transform.translation.x*1000.).round() as i64);
 state.phase+=1;
 if state.complete(){info!("OCP_LUA_ECS_VERIFIED steps=9 commits=2 rollbacks=6 unchanged=1 final=44");}
}
#[cfg(test)]mod tests{
 use super::*;
 #[test]fn ecs_transaction_sequence(){let mut v=ScriptValue(21);let mut t=Transform::from_xyz(0.021,0.,0.);for step in &STEPS{transaction(&mut v,&mut t,step);}assert_eq!(v.0,44);}
}
