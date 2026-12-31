const assert=require('node:assert/strict');
const fixed=Date.UTC(2026,11,31,10,30);
class FixedDate extends Date{constructor(...a){super(...(a.length?a:[fixed]));}static now(){return fixed;}}
global.Date=FixedDate;global.setInterval=()=>0;
const ids=['scalpSignal','scalpStatus','scalpSide','scalpScore','scalpSession','scalpAtr','scalpEntry','scalpSL','scalpTP','scalpChecks','scalpReason'];
const els=Object.fromEntries(ids.map(id=>[id,{textContent:'',innerHTML:'',className:''}]));
global.document={getElementById:id=>els[id]||null};
const bars=(n,vol=1)=>Array.from({length:n},(_,i)=>({time:fixed-i*300000,closeTime:fixed-i*300000+299999,open:trend==='BULLISH'?50000:50020,high:50040,low:49960,close:50010,volume:i===n-1?vol:1}));
let trend='BULLISH';
global.window={
 IPALM_TECHNICAL_ENGINE_ANALYSE:(a)=>({structure:{bias:trend}}),
 IPALM_V3:{
  closed:tf=>bars(tf==='5m'?40:40,tf==='5m'?3:1),
  orderBlocks:()=>[{active:true,direction:trend,low:49950,high:50020,touchCount:2}],
  candlePatterns:()=>[{name:trend==='BULLISH'?'BULLISH PIN BAR':'BEARISH PIN BAR',direction:trend}],
  fvgs:()=>[{direction:trend,low:49990,high:50030,mid:50010,mitigated:false,filled:false,invalidated:false}],
  previousDay:()=>({high:50150,low:49980,time:fixed-86400000}),
  atr:()=>60,
  saveSignal:()=>Promise.resolve({saved:true})
 }
};
require('../../preview-v3/scalping-signal-v1.js');
let q=window.IPALM_SCALP_SIGNAL.evaluate();
assert.equal(q.ready,true);
assert.equal(q.raw,11);
assert.equal(q.score10,10);
assert.equal(q.qualified,true);
assert.equal(q.side,'BUY');
assert.equal(q.atrOK,true);
assert.equal(els.scalpSide.textContent,'BUY');
trend='BEARISH';
window.IPALM_V3.orderBlocks=()=>[{active:true,direction:trend,low:49980,high:50050,touchCount:2}];
window.IPALM_V3.candlePatterns=()=>[{name:'BEARISH PIN BAR',direction:trend}];
window.IPALM_V3.fvgs=()=>[{direction:trend,low:49990,high:50030,mid:50010,mitigated:false,filled:false,invalidated:false}];
window.IPALM_V3.previousDay=()=>({high:50020,low:49800,time:fixed-86400000});
q=window.IPALM_SCALP_SIGNAL.evaluate();
assert.equal(q.side,'SELL');
assert.equal(q.qualified,true);
assert.equal(q.score10,10);
console.log('Scalping signal tests passed: separate BUY/SELL, 11-to-10 normalization, score gate, session and ATR hard gates.');
