//! Shared, integer-only compatibility vectors for the bounded behavior subset.
pub const BEHAVIOR: &str = include_str!("../lua-parity/fixtures/behavior.lua");
pub const VECTORS: &[(&str,i64)] = &[
    ("return -7 // 3",-3),
    ("return -7 % 3",2),
    ("return (5 << 3) | 3",43),
    ("local t={10,20,30}; return t[2]+#t",23),
    ("local x=0; for i=1,5 do x=x+i end; return x",15),
    ("return 9223372036854775807 + 1",i64::MIN),
    ("return #'abc'",3),
    ("local function f(x) return x*2 end; return f(21)",42),
];
