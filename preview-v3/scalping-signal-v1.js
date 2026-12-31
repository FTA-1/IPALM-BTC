/* Separate BTCUSD Scalping Playbook v3 signal.
   Binance USD-M Futures candles are a reference feed only. Exness spread,
   contract specification, execution price and account state are not available here.
   No orders are placed. All signal decisions use closed candles. */
(function(){
'use strict';
const V=window.IPALM_V3,$=id=>document.getElementById(id);
if(!V)throw new Error('IPALM data bridge unavailable for Scalping Signal v1');
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
const last=a=>Array.isArray(a)&&a.length?a[a.length-1]:null;
const directionName=d=>d==='BULLISH'?'BUY':d==='BEARISH'?'SELL':'WAIT';
const utcMinutes=()=>{const d=new Date();return d.getUTCHours()*60+d.getUTCMinutes();};
function session(){
 const m=utcMinutes();
 // London 09:10–13:00 UTC; New York 13:40–16:30 UTC.
 if(m>=550&&m<780)return{name:'LONDON PEAK',active:true};
 if(m>=820&&m<990)return{name:'NEW YORK PEAK',active:true};
 return{name:'OUTSIDE APPROVED WINDOW',active:false};
}
function score(){
 const m5=V.closed('5m')||[],m15=V.closed('15m')||[];
 if(m5.length<30||m15.length<30)return{ready:false,reason:'Waiting for at least 30 closed M5 and M15 candles.'};
 const c5=last(m5),c15=last(m15),price=c5.close,te=window.IPALM_TECHNICAL_ENGINE_ANALYSE;
 if(typeof te!=='function')return{ready:false,reason:'Technical analysis engine is not ready.'};
 const a5=te(m5,'5m'),a15=te(m15,'15m'),trend=a15.structure.bias;
 const aligned=(trend==='BULLISH'||trend==='BEARISH')&&a5.structure.bias===trend;
 const obs=(V.orderBlocks('15m')||[]).filter(x=>x.active&&x.direction===trend&&price>=x.low-100&&price<=x.high+100);
 const ob=obs[0]||null;
 const repeated=!!ob&&Number(ob.touchCount)>=2;
 const avgVol=m5.slice(-21,-1).reduce((s,c)=>s+c.volume,0)/20;
 const volumeSpike=avgVol>0&&c5.volume>=avgVol*1.5;
 const patterns=(V.candlePatterns('5m')||[]).filter(p=>['MARUBOZU','BULLISH PIN BAR','BEARISH PIN BAR'].includes(p.name));
 const pattern=patterns.at(-1)||null;
 const patternOK=!!pattern&&pattern.direction===trend;
 const gaps=(V.fvgs('15m')||[]).filter(g=>g.direction===trend&&!g.mitigated&&!g.filled&&!g.invalidated&&Math.min(Math.abs(price-g.low),Math.abs(price-g.high),Math.abs(price-g.mid))<=100);
 const fvg= gaps[0]||null;
 const prev=V.previousDay();
 let pdHold=false,pdText='No previous-day level rejection';
 if(prev){
  if(trend==='BULLISH'&&Math.abs(c15.low-prev.low)<=100&&c15.close>c15.open&&c15.close>prev.low){pdHold=true;pdText='Previous-day low rejection';}
  if(trend==='BEARISH'&&Math.abs(c15.high-prev.high)<=100&&c15.close<c15.open&&c15.close<prev.high){pdHold=true;pdText='Previous-day high rejection';}
 }
 const sess=session(),atr5=V.atr(m5,14),atrOK=Number.isFinite(atr5)&&atr5>=45;
 const items=[
  {name:'M15 ICT order block',points:2,pass:!!ob,detail:ob?'Active '+trend+' OB near price':'No active directional OB'},
  {name:'2+ retests of same zone',points:1,pass:repeated,detail:repeated?ob.touchCount+' retests':'Fewer than 2 recorded retests'},
  {name:'M5 volume spike',points:1,pass:volumeSpike,detail:volumeSpike?'At least 1.5× prior 20-bar average':'No 1.5× volume expansion'},
  {name:'M5 Pin Bar / Marubozu',points:2,pass:patternOK,detail:pattern?pattern.name+' · '+pattern.direction:'No qualifying pattern'},
  {name:'M15 trend structure',points:1,pass:trend==='BULLISH'||trend==='BEARISH',detail:trend||'Unclear'},
  {name:'M15 / M5 alignment',points:1,pass:aligned,detail:aligned?'Both '+trend:'Timeframes disagree'},
  {name:'Directional M15 FVG within $100',points:1,pass:!!fvg,detail:fvg?'Directional FVG nearby':'No qualifying nearby FVG'},
  {name:'Approved peak session',points:1,pass:sess.active,detail:sess.name},
  {name:'Previous-day level rejection',points:1,pass:pdHold,detail:pdText}
 ];
 const raw=items.reduce((s,x)=>s+(x.pass?x.points:0),0),score10=raw/11*10;
 const qualified=score10>=8&&sess.active&&atrOK&&aligned&&!!ob&&patternOK;
 return{ready:true,trend,side:directionName(trend),price,raw,score10,items,sess,atr5,atrOK,aligned,ob,pattern,fvg,pdHold,qualified,m5Time:c5.time,m15Time:c15.time};
}
function render(){
 const box=$('scalpSignal');if(!box)return;
 let q;try{q=score();}catch(e){$('scalpStatus').textContent='ENGINE ERROR';$('scalpReason').textContent=e.message;return;}
 if(!q.ready){$('scalpStatus').textContent='WAITING';$('scalpSide').textContent='WAIT';$('scalpReason').textContent=q.reason;return;}
 $('scalpScore').textContent=q.score10.toFixed(1)+'/10 · '+q.raw+'/11 raw';
 $('scalpSession').textContent=q.sess.name;
 $('scalpAtr').textContent=q.atr5===null?'—':'$'+fmt(q.atr5)+(q.atrOK?' · PASS':' · BELOW $45');
 $('scalpSide').textContent=q.qualified?q.side:'WAIT';
 $('scalpSide').className=q.qualified?(q.side==='BUY'?'ok':'bad'):'warn';
 $('scalpStatus').textContent=q.qualified?'QUALIFIED · MANUAL CHECK':q.score10>=8?'SCORE PASS · HARD GATE BLOCK':'WATCH ONLY';
 $('scalpStatus').className='pill '+(q.qualified?'ok':'warn');
 $('scalpChecks').innerHTML=q.items.map(x=>'<div class="event '+(x.pass?'goodline':'warningline')+'">'+(x.pass?'✓':'○')+' '+x.name+' · '+x.points+' pt · '+x.detail+'</div>').join('');
 const entry=q.price,side=q.trend,sl=side==='BULLISH'?entry-200:entry+200,tp=side==='BULLISH'?entry+400:entry-400;
 $('scalpEntry').textContent='$'+fmt(entry);
 $('scalpSL').textContent='$'+fmt(sl);
 $('scalpTP').textContent='$'+fmt(tp);
 $('scalpReason').textContent=q.qualified
  ?'Separate Scalping Playbook candidate. Confirm Exness BTCUSD quote, spread (≤$0.10 preferred; $0.10–$0.15 requires manual review; >$0.15 skip), 0.01 BTC contract, free margin, news and exact order levels. Binance Futures is only a reference feed.'
  :'No entry. '+(q.score10<8?'Normalized score is below 8/10. ': '')+(!q.sess.active?'Outside approved session. ':'')+(!q.atrOK?'M5 ATR is below $45. ':'')+(!q.aligned?'M15/M5 not aligned. ':'')+(!q.ob?'No active directional M15 order block. ':'')+(!q.patternOK?'No directional M5 Pin Bar / Marubozu. ':'');
 if(q.qualified&&window.IPALM_V3.saveSignal){
  const id='IPALM-BTC-SCALP-v1-'+q.side+'-'+q.m5Time;
  if(!window.__IPALM_SCALP_SAVED)window.__IPALM_SCALP_SAVED=new Set();
  if(!window.__IPALM_SCALP_SAVED.has(id)){
   window.__IPALM_SCALP_SAVED.add(id);
   window.IPALM_V3.saveSignal({id,strategyVersion:'BTCUSD-SCALPING-PLAYBOOK-v3.0-separate',symbol:'EXNESS:BTCUSD',market:'EXNESS_REFERENCE_BINANCE_USDS_M_FUTURES',timeframe:'M15_SETUP_M5_CONFIRM',direction:q.side,entry,stopLoss:sl,takeProfit:tp,plannedRR:2,stopDistance:200,targetDistance:400,confluenceScore:Number(q.score10.toFixed(3)),rawConfluencePoints:q.raw,session:q.sess.name,pattern:q.pattern?.name||null,candleTime:q.m5Time,outcome:'PENDING',executionStatus:'MANUAL_BROKER_VERIFICATION_REQUIRED'}).catch(e=>{window.__IPALM_SCALP_SAVED.delete(id);$('scalpReason').textContent+=' Journal save failed: '+e.message;});
  }
 }
}
window.IPALM_SCALP_SIGNAL={evaluate:score,session};
render();setInterval(()=>{try{render();}catch(e){console.error('Scalping Signal',e);}},5000);
})();