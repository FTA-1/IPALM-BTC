const assert=require('node:assert/strict');
global.window={IPALM_V3:{closed:()=>[],structure:()=>({ready:true,highs:[],lows:[],events:[]}),orderBlocks:()=>[],atr:()=>10},IPALM_redrawChart:null};
require('../../preview-v3/technical-engine-v2.js');
const E=window.IPALM_TECHNICAL_ENGINE;
assert.equal(E.version,2,'technical engine version');
const bars=Array.from({length:60},(_,i)=>({time:i*300000,open:100,high:101,low:99,close:100,volume:1,closed:true}));
bars[40]={time:40*300000,open:105,high:106,low:98,close:100,volume:1,closed:true};
bars[41]={time:41*300000,open:100,high:120,low:99,close:118,volume:2,closed:true};
for(let i=42;i<60;i++)bars[i]={time:i*300000,open:118,high:120,low:110,close:119,volume:1,closed:true};
const structure={ready:true,events:[{direction:'BULLISH',kind:'BOS',index:41,time:bars[41].time,price:110}],highs:[],lows:[]};
let result=E.detectOrderBlocks('15m',structure,bars);
assert.equal(result.blocks.length,1,'one qualifying displacement+BOS OB');
assert.equal(result.blocks[0].active,true,'fresh OB remains active');
assert.equal(result.blocks[0].direction,'BULLISH');
assert.equal(result.blocks[0].time,bars[40].time,'last opposing candle defines origin');
const filled=bars.slice();filled[59]={...filled[59],low:97,close:99};
result=E.detectOrderBlocks('15m',structure,filled);
assert.equal(result.blocks[0].fullyMitigated,true,'full zone traversal marks OB consumed');
assert.equal(result.blocks[0].active,false,'consumed OB is removed from active drawings');
const invalid=bars.slice();invalid[59]={...invalid[59],low:96,close:97};
result=E.detectOrderBlocks('15m',structure,invalid);
assert.equal(result.blocks[0].invalidated,true,'close through distal edge invalidates OB');
const candleSet=[
 {open:105,high:106,low:99,close:100,time:1},
 {open:100,high:101,low:98,close:99,time:2},
 {open:98,high:107,low:97,close:106,time:3}
];
assert(E.candlePatterns(candleSet).some(x=>x.name==='BULLISH ENGULFING'),'bullish engulfing detector');
const levels=window.calculateSignalLevels('BULLISH',{ready:true,highs:[{price:110,index:10,confirmedAt:10,time:10}],lows:[{price:90,index:20,confirmedAt:20,time:20}]},Array.from({length:30},(_,i)=>({time:i*300000,closeTime:(i+1)*300000,open:100,high:101,low:99,close:100,volume:1})));
console.log('2R level test result:',levels);\nassert(levels&&levels.rr>=2,'projected target enforces minimum 2R');
assert(Math.abs(levels.takeProfit-(levels.entry+2*(levels.entry-levels.stopLoss)))<1e-8,'fallback target is exactly 2R');
console.log('Technical engine tests passed: displacement+BOS OB, mitigation, invalidation, candle pattern, and 2R target.');
