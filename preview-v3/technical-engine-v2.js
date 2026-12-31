/* IPALM Technical Engine v2 — causal BTCUSDT structure, OB and chart annotations.
   Uses Binance BTCUSDT closed candles only for analysis. No order execution. */
(function(){
'use strict';
const V=window.IPALM_V3;
if(!V)throw new Error('IPALM bridge missing for Technical Engine v2');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const last=a=>a&&a.length?a[a.length-1]:null;
const atr=(bars,n=14)=>V.atr(bars,n);
const money=n=>'$'+Number(n).toLocaleString('en-US',{maximumFractionDigits:1});
const body=c=>Math.abs(c.close-c.open);
const bullish=c=>c.close>c.open;
const bearish=c=>c.close<c.open;
const overlaps=(a,b)=>a.low<=b.high&&a.high>=b.low;

/* Displacement + confirmed structural break + last opposing candle.
   A block ceases to be active after a distal sweep/fill or a close through it. */
function detectOrderBlocks(interval,structure,barsOverride){
 const bars=barsOverride||V.closed(interval),vol=atr(bars),events=structure?.events||[];
 if(!structure?.ready||!vol||bars.length<30)return{ready:false,blocks:[]};
 const blocks=[],seen=new Set();
 for(const event of events){
  if(!['BOS','CHoCH'].includes(event.kind))continue;
  const i=event.index,impulse=bars[i];
  if(!impulse||i<2)continue;
  const range=impulse.high-impulse.low,realBody=body(impulse);
  if(range<vol*1.15||realBody<vol*0.8)continue;
  const closePosition=range?(impulse.close-impulse.low)/range:0.5;
  if(event.direction==='BULLISH'&&closePosition<0.72)continue;
  if(event.direction==='BEARISH'&&closePosition>0.28)continue;
  let origin=-1;
  for(let j=i-1;j>=Math.max(0,i-8);j--){
   if(event.direction==='BULLISH'?bearish(bars[j]):bullish(bars[j])){origin=j;break;}
  }
  if(origin<0)continue;
  const base=bars[origin],key=interval+'|'+event.direction+'|'+base.time+'|'+event.time;
  if(seen.has(key))continue;seen.add(key);
  let touchCount=0,inside=false,fullyMitigated=false,invalidated=false,firstTouch=null,mitigationTime=null,invalidationTime=null;
  for(let j=i+1;j<bars.length;j++){
   const bar=bars[j],hit=overlaps(bar,base);
   if(hit&&!inside){touchCount++;if(firstTouch===null)firstTouch=bar.time;}
   inside=hit;
   if(event.direction==='BULLISH'&&bar.low<=base.low){fullyMitigated=true;if(mitigationTime===null)mitigationTime=bar.time;}
   if(event.direction==='BEARISH'&&bar.high>=base.high){fullyMitigated=true;if(mitigationTime===null)mitigationTime=bar.time;}
   if(event.direction==='BULLISH'&&bar.close<base.low){invalidated=true;if(invalidationTime===null)invalidationTime=bar.time;}
   if(event.direction==='BEARISH'&&bar.close>base.high){invalidated=true;if(invalidationTime===null)invalidationTime=bar.time;}
  }
  const active=!fullyMitigated&&!invalidated;
  blocks.push({id:key,interval,direction:event.direction,type:'ORDER BLOCK',
   low:base.low,high:base.high,time:base.time,originIndex:origin,
   breakTime:event.time,breakIndex:i,breakKind:event.kind,
   displacement:realBody/vol,rangeAtr:range/vol,closePosition,
   touchCount,firstTouch,fullyMitigated,mitigated:fullyMitigated,
   mitigationTime,invalidated,invalidationTime,active});
 }
 return{ready:true,blocks:blocks.sort((a,b)=>b.breakTime-a.breakTime).slice(0,40)};
}
window.analyseOrderBlocks=detectOrderBlocks;
V.orderBlocks=(interval)=>detectOrderBlocks(interval,V.structure(interval)).blocks;

/* Closed-candle patterns. The chart may show a forming candle, but pattern
   labels only print after the candle closes to avoid repainting. */
function candlePatterns(bars){
 const out=[];if(!bars||bars.length<3)return out;
 const n=bars.length,c=bars[n-1],p=bars[n-2],pp=bars[n-3];
 const r=c.high-c.low,b=body(c),upper=c.high-Math.max(c.open,c.close),lower=Math.min(c.open,c.close)-c.low;
 const add=(name,direction,index=n-1)=>out.push({name,direction,time:bars[index].time,index});
 if(r>0&&b/r<=0.1)add('DOJI',null);
 if(r>0&&b/r>=0.88)add('MARUBOZU',bullish(c)?'BULLISH':'BEARISH');
 if(r>0&&b/r<=0.42&&lower>=Math.max(b*2.2,r*.45)&&upper<=r*.25)add('HAMMER', 'BULLISH');
 if(r>0&&b/r<=0.42&&upper>=Math.max(b*2.2,r*.45)&&lower<=r*.25)add('SHOOTING STAR','BEARISH');
 if(c.high<=p.high&&c.low>=p.low)add('INSIDE BAR',null);
 if(bullish(c)&&bearish(p)&&c.open<=p.close&&c.close>=p.open)add('BULLISH ENGULFING','BULLISH',n-1);
 if(bearish(c)&&bullish(p)&&c.open>=p.close&&c.close<=p.open)add('BEARISH ENGULFING','BEARISH',n-1);
 const mid=(pp.open+pp.close)/2;
 if(bearish(pp)&&body(p)<body(pp)*.55&&bullish(c)&&c.close>mid)add('MORNING STAR','BULLISH',n-1);
 if(bullish(pp)&&body(p)<body(pp)*.55&&bearish(c)&&c.close<mid)add('EVENING STAR','BEARISH',n-1);
 const tol=Math.max((atr(bars)||0)*.12,c.close*.00025);
 if(Math.abs(c.high-p.high)<=tol&&bearish(c)&&bullish(p))add('TWEEZER TOP','BEARISH');
 if(Math.abs(c.low-p.low)<=tol&&bullish(c)&&bearish(p))add('TWEEZER BOTTOM','BULLISH');
 if(r>0&&b/r<=.42&&lower>upper&&lower>=r*.45)add('BULLISH PIN BAR','BULLISH');
 if(r>0&&b/r<=.42&&upper>lower&&upper>=r*.45)add('BEARISH PIN BAR','BEARISH');
 if(r>0&&b/r<=.3&&upper>=r*.25&&lower>=r*.25)add('SPINNING TOP',null);
 const midpoint=(p.open+p.close)/2;
 if(bearish(p)&&bullish(c)&&c.open<p.low&&c.close>midpoint&&c.close<p.open)add('PIERCING LINE','BULLISH');
 if(bullish(p)&&bearish(c)&&c.open>p.high&&c.close<midpoint&&c.close>p.open)add('DARK CLOUD COVER','BEARISH');
 if(bearish(p)&&bullish(c)&&c.open>p.close&&c.close<p.open)add('BULLISH HARAMI','BULLISH');
 if(bullish(p)&&bearish(c)&&c.open<p.open&&c.close>p.close)add('BEARISH HARAMI','BEARISH');
 if(bars.length>=3){
  const a=bars[n-3],m=bars[n-2];
  if(bullish(a)&&bullish(m)&&bullish(c)&&m.close>a.close&&c.close>m.close&&m.open>=Math.min(a.open,a.close)&&m.open<=Math.max(a.open,a.close)&&c.open>=Math.min(m.open,m.close)&&c.open<=Math.max(m.open,m.close))add('THREE WHITE SOLDIERS','BULLISH');
  if(bearish(a)&&bearish(m)&&bearish(c)&&m.close<a.close&&c.close<m.close&&m.open>=Math.min(a.open,a.close)&&m.open<=Math.max(a.open,a.close)&&c.open>=Math.min(m.open,m.close)&&c.open<=Math.max(m.open,m.close))add('THREE BLACK CROWS','BEARISH');
 }
 return out;
}
function chartPatterns(structure,bars){
 const out=[],hs=(structure?.highs||[]).slice(-8),ls=(structure?.lows||[]).slice(-8);
 if(!hs.length||!ls.length||bars.length<30)return out;
 const vol=atr(bars)||0,price=last(bars)?.close||1,tol=Math.max(vol*.3,price*.0005),latestBar=last(bars);
 const add=(name,dir,level,points,confirmed)=>out.push({name,direction:dir,level,points,confirmed,time:latestBar.time});
 const h=hs.slice(-3),l=ls.slice(-3);
 if(h.length>=2&&Math.abs(h.at(-1).price-h.at(-2).price)<=tol){
  const between=ls.filter(x=>x.time>h.at(-2).time&&x.time<h.at(-1).time).at(-1);
  if(between)add('DOUBLE TOP','BEARISH',between.price,h.slice(-2),latestBar.close<between.price);
 }
 if(l.length>=2&&Math.abs(l.at(-1).price-l.at(-2).price)<=tol){
  const between=hs.filter(x=>x.time>l.at(-2).time&&x.time<l.at(-1).time).at(-1);
  if(between)add('DOUBLE BOTTOM','BULLISH',between.price,l.slice(-2),latestBar.close>between.price);
 }
 if(h.length===3&&l.length>=2){
  const [a,b,c]=h,shoulders=Math.abs(a.price-c.price)<=tol;
  const neck=ls.filter(x=>x.time>a.time&&x.time<c.time);
  if(shoulders&&b.price>a.price+tol&&neck.length>=2){
   const level=(neck[0].price+neck.at(-1).price)/2;
   add('HEAD & SHOULDERS','BEARISH',level,h,latestBar.close<level);
  }
 }
 if(l.length===3&&h.length>=2){
  const [a,b,c]=l,shoulders=Math.abs(a.price-c.price)<=tol;
  const neck=hs.filter(x=>x.time>a.time&&x.time<c.time);
  if(shoulders&&b.price<a.price-tol&&neck.length>=2){
   const level=(neck[0].price+neck.at(-1).price)/2;
   add('INVERSE HEAD & SHOULDERS','BULLISH',level,l,latestBar.close>level);
  }
 }
 if(h.length>=3&&l.length>=3){
  const h3=h.slice(-3),l3=l.slice(-3);
  const hFlat=Math.max(...h3.map(x=>x.price))-Math.min(...h3.map(x=>x.price))<=tol;
  const lFlat=Math.max(...l3.map(x=>x.price))-Math.min(...l3.map(x=>x.price))<=tol;
  const risingL=l3[2].price>l3[0].price+tol,fallingH=h3[2].price<h3[0].price-tol;
  if(hFlat&&risingL)add('ASCENDING TRIANGLE','BULLISH',Math.max(...h3.map(x=>x.price)),h3,latestBar.close>Math.max(...h3.map(x=>x.price)));
  if(lFlat&&fallingH)add('DESCENDING TRIANGLE','BEARISH',Math.min(...l3.map(x=>x.price)),l3,latestBar.close<Math.min(...l3.map(x=>x.price)));
  if(risingL&&fallingH)add('SYMMETRICAL TRIANGLE','NEUTRAL',null,[...h3,...l3],false);
  const span=Math.max(1,h3[2].index-h3[0].index),hslope=(h3[2].price-h3[0].price)/span,lslope=(l3[2].price-l3[0].price)/span;
  const parallel=Math.abs(hslope-lslope)*span<=tol*2;
  if(hslope>0&&lslope>0&&parallel)add('RISING CHANNEL','BULLISH',null,[...h3,...l3],false);
  if(hslope<0&&lslope<0&&parallel)add('FALLING CHANNEL','BEARISH',null,[...h3,...l3],false);
  if(hslope>0&&lslope>hslope+tol/span)add('RISING WEDGE','BEARISH',null,[...h3,...l3],false);
  if(hslope<0&&lslope<hslope-tol/span)add('FALLING WEDGE','BULLISH',null,[...h3,...l3],false);
 }
 if(bars.length>=20){
  const impulse=bars.slice(-15,-5),flag=bars.slice(-5),start=impulse[0]?.close,end=impulse.at(-1)?.close;
  const move=end-start,flagMove=flag.at(-1).close-flag[0].close,volatility=vol||0;
  if(volatility&&move>2*volatility&&flagMove<0&&Math.abs(flagMove)<Math.abs(move)*.5)add('BULL FLAG','BULLISH',Math.max(...flag.map(x=>x.high)),[],latestBar.close>Math.max(...flag.map(x=>x.high)));
  if(volatility&&move< -2*volatility&&flagMove>0&&Math.abs(flagMove)<Math.abs(move)*.5)add('BEAR FLAG','BEARISH',Math.min(...flag.map(x=>x.low)),[],latestBar.close<Math.min(...flag.map(x=>x.low)));
 }
 return out.slice(-10);
}
function liquidityPools(interval,barsOverride,structureOverride){
 const bars=barsOverride||V.closed(interval),s=structureOverride||V.structure(interval),vol=atr(bars)||0;
 if(!s?.ready)return{pools:[],sweeps:[]};
 const tol=Math.max(vol*.15,(last(bars)?.close||1)*.0003),pools=[],sweeps=[];
 for(const [side,points] of [['HIGH',s.highs],['LOW',s.lows]]){
  const src=points.slice(-24);const used=new Set();
  for(let i=0;i<src.length;i++){
   if(used.has(i))continue;
   const group=[src[i]];for(let j=i+1;j<src.length;j++)if(Math.abs(src[j].price-src[i].price)<=tol){group.push(src[j]);used.add(j);}
   if(group.length<2)continue;
   const level=group.reduce((a,x)=>a+x.price,0)/group.length,from=Math.max(...group.map(x=>x.confirmedAt||x.index));
   let swept=null,broken=false;
   for(let k=from+1;k<bars.length;k++){
    const b=bars[k],wickTaken=side==='HIGH'?b.high>level:b.low<level;
    const rejection=side==='HIGH'?b.close<level:b.close>level;
    if(wickTaken&&rejection){swept={time:b.time,index:k,price:side==='HIGH'?b.high:b.low,broken:false};break;}
    if(side==='HIGH'?b.close>level:b.close<level){broken=true;swept={time:b.time,index:k,price:level,broken:true};break;}
   }
   const pool={side,level,count:group.length,time:group[0].time,fromIndex:from,swept:!!swept,broken,sweep:swept};
   if(swept)sweeps.push(pool);else pools.push(pool);
  }
 }
 return{pools:pools.slice(-6),sweeps:sweeps.slice(-6)};
}
function structureFromBars(candles){
 const left=3,right=3,n=candles?.length||0;
 if(n<40)return{ready:false,bias:'Insufficient data',highs:[],lows:[],events:[],latestEvent:null};
 const highs=[],lows=[];
 for(let i=left;i<n-right;i++){
  const p=candles[i];let ih=true,il=true;
  for(let j=i-left;j<=i+right;j++){if(j===i)continue;if(candles[j].high>=p.high)ih=false;if(candles[j].low<=p.low)il=false;}
  if(ih){const prev=last(highs);highs.push({price:p.high,time:p.time,index:i,confirmedAt:i+right,type:!prev?'SH':p.high>prev.price?'HH':p.high<prev.price?'LH':'EQ'});}
  if(il){const prev=last(lows);lows.push({price:p.low,time:p.time,index:i,confirmedAt:i+right,type:!prev?'SL':p.low>prev.price?'HL':p.low<prev.price?'LL':'EQ'});}
 }
 const eligibleH=[],eligibleL=[],brokenH=new Set(),brokenL=new Set(),events=[];
 let ph=0,pl=0;
 const biasNow=()=>{const hh=eligibleH.slice(-2),ll=eligibleL.slice(-2);if(hh.length<2||ll.length<2)return'RANGE / UNCLEAR';if(hh[1].type==='HH'&&ll[1].type==='HL')return'BULLISH';if(hh[1].type==='LH'&&ll[1].type==='LL')return'BEARISH';return'RANGE / UNCLEAR';};
 for(let i=1;i<n;i++){
  while(ph<highs.length&&highs[ph].confirmedAt<i)eligibleH.push(highs[ph++]);
  while(pl<lows.length&&lows[pl].confirmedAt<i)eligibleL.push(lows[pl++]);
  const prior=biasNow(),prev=candles[i-1],cur=candles[i],ch=[],cl=[];
  for(const p of eligibleH)if(!brokenH.has(p.index)&&prev.close<=p.price&&cur.close>p.price)ch.push(p);
  for(const p of eligibleL)if(!brokenL.has(p.index)&&prev.close>=p.price&&cur.close<p.price)cl.push(p);
  if(ch.length){ch.forEach(p=>brokenH.add(p.index));const level=ch.reduce((best,p)=>p.price>best.price?p:best,ch[0]);events.push({direction:'BULLISH',kind:prior==='BEARISH'?'CHoCH':prior==='BULLISH'?'BOS':'BREAK · UNCLASSIFIED',time:cur.time,index:i,price:level.price,levels:ch.length});}
  if(cl.length){cl.forEach(p=>brokenL.add(p.index));const level=cl.reduce((best,p)=>p.price<best.price?p:best,cl[0]);events.push({direction:'BEARISH',kind:prior==='BULLISH'?'CHoCH':prior==='BEARISH'?'BOS':'BREAK · UNCLASSIFIED',time:cur.time,index:i,price:level.price,levels:cl.length});}
 }
 const validH=highs.filter(p=>p.confirmedAt<n),validL=lows.filter(p=>p.confirmedAt<n);
 const hh=validH.slice(-2),ll=validL.slice(-2);
 const bias=hh.length<2||ll.length<2?'RANGE / UNCLEAR':hh[1].type==='HH'&&ll[1].type==='HL'?'BULLISH':hh[1].type==='LH'&&ll[1].type==='LL'?'BEARISH':'RANGE / UNCLEAR';
 return{ready:true,bias,highs:validH,lows:validL,events,latestEvent:last(events),lastClose:last(candles)?.close};
}
function fvgFromBars(bars){
 const vol=atr(bars);if(!vol||bars.length<40)return[];
 const out=[];
 for(let i=2;i<bars.length;i++){
  const a=bars[i-2],c=bars[i];
  if(a.high<c.low){const low=a.high,high=c.low;if(high-low<vol*.05)continue;let touched=false,filled=false,invalid=false;
   for(let j=i+1;j<bars.length;j++){const b=bars[j];if(b.low<=high)touched=true;if(b.low<=low)filled=true;if(b.close<low)invalid=true;}
   out.push({direction:'BULLISH',low,high,mid:(low+high)/2,time:c.time,index:i,mitigated:touched,filled,invalidated:invalid});
  }
  if(a.low>c.high){const low=c.high,high=a.low;if(high-low<vol*.05)continue;let touched=false,filled=false,invalid=false;
   for(let j=i+1;j<bars.length;j++){const b=bars[j];if(b.high>=low)touched=true;if(b.high>=high)filled=true;if(b.close>high)invalid=true;}
   out.push({direction:'BEARISH',low,high,mid:(low+high)/2,time:c.time,index:i,mitigated:touched,filled,invalidated:invalid});
  }
 }
 return out.slice(-30).reverse();
}
function analyseBars(bars,interval='5m'){
 const structure=structureFromBars(bars),orderBlocks=detectOrderBlocks(interval,structure,bars).blocks;
 return{structure,orderBlocks,fvgs:fvgFromBars(bars),candlePatterns:candlePatterns(bars),chartPatterns:chartPatterns(structure,bars),liquidity:liquidityPools(interval,bars,structure)};
}
window.IPALM_TECHNICAL_ENGINE_ANALYSE=analyseBars;
V.candlePatterns=(interval)=>candlePatterns(V.closed(interval));
V.chartPatterns=(interval)=>chartPatterns(V.structure(interval),V.closed(interval));
V.liquidityPools=liquidityPools;

/* Structural stop + ATR safety buffer; TP is never below 2R.
   If no valid opposing pivot exists, use the active OB distal edge. */
window.calculateSignalLevels=function(direction,structure5,candles){
 const entry=last(candles)?.close,vol=atr(candles);
 if(!Number.isFinite(entry)||!vol||!structure5?.ready)return null;
 const i=candles.length-1,buffer=vol*.15;
 const highs=structure5.highs.filter(p=>p.index<i&&p.confirmedAt<=i);
 const lows=structure5.lows.filter(p=>p.index<i&&p.confirmedAt<=i);
 const obs=V.orderBlocks('5m').filter(x=>x.active&&x.direction===direction);
 let stopLoss,targetPivot,risk,takeProfit;
 if(direction==='BULLISH'){
  const pivot=lows.filter(p=>p.price<entry).at(-1);
  const ob=obs.filter(x=>x.low<entry).sort((a,b)=>b.breakTime-a.breakTime)[0];
  const base=pivot&&ob?Math.min(pivot.price,ob.low):pivot?pivot.price:ob?.low;
  if(!Number.isFinite(base))return null;
  stopLoss=base-buffer;risk=entry-stopLoss;
  const targets=highs.filter(p=>p.price>=entry+2*risk).sort((a,b)=>a.price-b.price);
  targetPivot=targets[0]||null;takeProfit=targetPivot?targetPivot.price:entry+2*risk;
 }else if(direction==='BEARISH'){
  const pivot=highs.filter(p=>p.price>entry).at(-1);
  const ob=obs.filter(x=>x.high>entry).sort((a,b)=>b.breakTime-a.breakTime)[0];
  const base=pivot&&ob?Math.max(pivot.price,ob.high):pivot?pivot.price:ob?.high;
  if(!Number.isFinite(base))return null;
  stopLoss=base+buffer;risk=stopLoss-entry;
  const targets=lows.filter(p=>p.price<=entry-2*risk).sort((a,b)=>b.price-a.price);
  targetPivot=targets[0]||null;takeProfit=targetPivot?targetPivot.price:entry-2*risk;
 }else return null;
 const reward=direction==='BULLISH'?takeProfit-entry:entry-takeProfit,rr=reward/risk;
 if(!(risk>0&&reward>0&&rr>=2-1e-9))return null;
 return{entry,stopLoss,takeProfit,rr,candleTime:last(candles).time,candleCloseTime:last(candles).closeTime,
  stopPivotTime:null,targetPivotTime:targetPivot?.time||null,stopBuffer:buffer,targetType:targetPivot?'STRUCTURAL_TARGET_AT_OR_BEYOND_2R':'PROJECTED_MINIMUM_2R'};
};

/* Overlay all active structures; old swept liquidity and consumed OBs are not drawn. */
const priorOverlay=window.drawPlaybookOverlay;
window.drawPlaybookOverlay=function(o){
 if(priorOverlay)priorOverlay(o);
 const {ctx,data,width,height,low,high,y}=o;if(!data?.length)return;
 const first=data[0].time,lastTime=data.at(-1).time,left=o.plotLeft??15,right=o.plotRight??width-15;
 const x=t=>left+clamp((t-first)/Math.max(1,lastTime-first),0,1)*(right-left);
 const visible=t=>t>=first&&t<=lastTime;
 const line=(price,label,color,dash=[3,4])=>{
  if(!Number.isFinite(price)||price<low||price>high)return;
  const yy=y(price);ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.setLineDash(dash);
  ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=color;ctx.font='bold 9px system-ui';ctx.fillText(label+' '+money(price),left+4,Math.max(10,yy-3));ctx.restore();
 };
 const selected=V.tf(),bars=V.closed(selected),s=V.structure(selected);
 // Active equal-high/low liquidity only. Once swept, the pool line disappears.
 const liq=liquidityPools(selected);
 liq.pools.forEach(p=>line(p.level,p.side==='HIGH'?'EQH LIQUIDITY':'EQL LIQUIDITY',p.side==='HIGH'?'#ff9c72':'#71baff',[5,3]));
 liq.sweeps.filter(p=>visible(p.sweep.time)).forEach(p=>{
  const xx=x(p.sweep.time),yy=y(p.sweep.price);ctx.save();ctx.fillStyle=p.side==='HIGH'?'#ff9c72':'#71baff';
  ctx.beginPath();ctx.arc(xx,yy,4,0,Math.PI*2);ctx.fill();ctx.font='bold 9px system-ui';
  ctx.fillText(p.side==='HIGH'?'BSL TAKEN':'SSL TAKEN',Math.min(width-90,xx+4),Math.max(10,yy-7));ctx.restore();
 });
 const markTaken=(time,price,label,color)=>{
  if(!visible(time)||price<low||price>high)return;const xx=x(time),yy=y(price);
  ctx.save();ctx.fillStyle=color;ctx.beginPath();ctx.arc(xx,yy,4,0,Math.PI*2);ctx.fill();
  ctx.font='bold 9px system-ui';ctx.fillText(label,Math.max(3,Math.min(width-95,xx+4)),Math.max(10,yy-8));ctx.restore();
 };
 const m5=V.closed('5m'),day=V.previousDay();
 if(day){
  const dayEnd=day.time+86400000;
  const ph=m5.find(b=>b.time>=dayEnd&&b.high>day.high),pl=m5.find(b=>b.time>=dayEnd&&b.low<day.low);
  if(ph)markTaken(ph.time,ph.high,'PDH TAKEN','#ffbd59');
  if(pl)markTaken(pl.time,pl.low,'PDL TAKEN','#ffbd59');
 }
 if(m5.length){
  const d0=new Date(m5.at(-1).time),start=Date.UTC(d0.getUTCFullYear(),d0.getUTCMonth(),d0.getUTCDate()),asia=m5.filter(b=>b.time>=start&&b.time<start+8*3600000);
  if(asia.length>=90){
   const ah=Math.max(...asia.map(b=>b.high)),al=Math.min(...asia.map(b=>b.low));
   const ahit=m5.find(b=>b.time>=start+8*3600000&&b.high>ah),alit=m5.find(b=>b.time>=start+8*3600000&&b.low<al);
   if(ahit)markTaken(ahit.time,ahit.high,'ASIA HIGH TAKEN','#70aaff');
   if(alit)markTaken(alit.time,alit.low,'ASIA LOW TAKEN','#70aaff');
  }
 }
 // Mark BOS / CHoCH at the confirmed break candle.
 (s?.events||[]).filter(e=>visible(e.time)).slice(-2).forEach(e=>{
  const xx=x(e.time),yy=y(e.price);if(yy<0||yy>height)return;
  ctx.save();ctx.fillStyle=e.direction==='BULLISH'?'#35c98b':'#ff6878';ctx.font='bold 9px system-ui';
  ctx.fillText(e.kind,Math.min(width-70,xx+3),Math.max(11,yy-8));ctx.restore();
 });
 // Closed candle pattern annotations.
 const cps=candlePatterns(bars).filter(p=>visible(p.time));
 cps.slice(-2).forEach(p=>{
  const b=bars[p.index],xx=x(p.time),yy=y(p.direction==='BEARISH'?b.high:b.low);
  ctx.save();ctx.fillStyle=p.direction==='BEARISH'?'#ff8a96':p.direction==='BULLISH'?'#62dfa9':'#d4c27a';
  ctx.font='bold 9px system-ui';ctx.fillText(p.name,Math.max(2,Math.min(width-112,xx-22)),Math.max(10,Math.min(height-80,yy+(p.direction==='BEARISH'?-8:13))));ctx.restore();
 });
 // Detected chart patterns and their neckline / breakout level.
 chartPatterns(s,bars).forEach(p=>{
  const color=p.direction==='BEARISH'?'#ff8291':p.direction==='BULLISH'?'#55d9a0':'#d6bd76';
  if(Number.isFinite(p.level))line(p.level,p.name+(p.confirmed?' CONFIRMED':' DEVELOPING'),color,[2,3]);
  else if(p.points?.length>=6){
   const hi=p.points.slice(0,3),lo=p.points.slice(3,6);
   ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.setLineDash([5,3]);
   [[hi[0],hi[2]],[lo[0],lo[2]]].forEach(pair=>{ctx.beginPath();ctx.moveTo(x(pair[0].time),y(pair[0].price));ctx.lineTo(x(pair[1].time),y(pair[1].price));ctx.stroke();});
   ctx.setLineDash([]);ctx.fillStyle=color;ctx.font='bold 9px system-ui';ctx.fillText(p.name,Math.max(3,width-145),13);ctx.restore();
  }
 });
};
window.IPALM_TECHNICAL_ENGINE={version:2,detectOrderBlocks,candlePatterns,chartPatterns,liquidityPools,analyseBars,structureFromBars,fvgFromBars};
if(window.IPALM_redrawChart)window.IPALM_redrawChart();
console.info('IPALM Technical Engine v2 loaded: displacement+BOS OB, liquidity, candle and chart patterns.');
})();