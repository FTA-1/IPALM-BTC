/* IPALM BTCUSD Scalping Playbook v3 dashboard layer.
 * Deterministic visual analysis; Binance BTCUSDT is reference data only.
 * All signal rules use closed candles. No broker execution or spread/news feed.
 */
(() => {
'use strict';
const $=id=>document.getElementById(id), V=window.IPALM_V3;
if(!V){console.error('IPALM v3 bridge missing');return;}
const money=n=>'$'+Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
const fmtTime=t=>new Date(t).toISOString().slice(11,16)+' UTC';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const latest=a=>a?.[a.length-1]||null;
function sessionState(t=Date.now()){
 const d=new Date(t),m=d.getUTCHours()*60+d.getUTCMinutes();
 const london=m>=540&&m<840,ny=m>=810&&m<990;
 return {active:london||ny,name:london&&ny?'LONDON / NY OVERLAP':london?'LONDON PEAK':ny?'NEW YORK PEAK':'OUTSIDE PEAK'};
}
function asiaRange(){
 const bars=V.closed('5m'),now=Date.now(),d=new Date(now);
 const start=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());
 const a=bars.filter(c=>c.time>=start&&c.time<start+8*3600000);
 return a.length?{high:Math.max(...a.map(c=>c.high)),low:Math.min(...a.map(c=>c.low)),count:a.length}:null;
}
function detectCandlestickPatterns(c,prev,prev2){
 const out=[];if(!c)return out;
 const range=c.high-c.low,body=Math.abs(c.close-c.open),up=c.close>=c.open;
 const upper=c.high-Math.max(c.open,c.close),lower=Math.min(c.open,c.close)-c.low;
 if(range>0&&body/range<=.10)out.push('DOJI');
 if(range>0&&body/range>=.88)out.push('MARUBOZU');
 if(range>0&&Math.max(upper,lower)>=Math.max(body*2.2,range*.45)&&body/range<=.42){out.push('PIN BAR');out.push(lower>upper?'HAMMER':'SHOOTING STAR');}
 if(prev){
  const pBody=Math.abs(prev.close-prev.open),pUp=prev.close>=prev.open;
  if(up&&!pUp&&c.open<=prev.close&&c.close>=prev.open)out.push('BULLISH ENGULFING');
  if(!up&&pUp&&c.open>=prev.close&&c.close<=prev.open)out.push('BEARISH ENGULFING');
  if(c.high<=prev.high&&c.low>=prev.low)out.push('INSIDE BAR');
  const tol=Math.max(range*.06,c.close*.00015);
  if(Math.abs(c.high-prev.high)<=tol)out.push('TWEEZER TOP');
  if(Math.abs(c.low-prev.low)<=tol)out.push('TWEEZER BOTTOM');
  if(pUp&&!up&&c.open>prev.close&&c.close<(prev.open+prev.close)/2&&c.close>prev.open)out.push('DARK CLOUD COVER');
  if(!pUp&&up&&c.open<prev.close&&c.close>(prev.open+prev.close)/2&&c.close<prev.open)out.push('PIERCING LINE');
  if(up===pUp&&body<range*.35)out.push('SPINNING TOP');
  if((up&&!pUp&&c.open>prev.close&&c.close<prev.open)||(!up&&pUp&&c.open<prev.close&&c.close>prev.open))out.push('HARAMI');
 }
 if(prev2&&prev){
  const r2=prev2.high-prev2.low,mid2=(prev2.open+prev2.close)/2;
  if(prev2.close<prev2.open&&Math.abs(prev.close-prev.open)<r2*.35&&up&&c.close>mid2)out.push('MORNING STAR');
  if(prev2.close>prev2.open&&Math.abs(prev.close-prev.open)<r2*.35&&!up&&c.close<mid2)out.push('EVENING STAR');
  if(prev2.close<prev2.open&&prev.close>prev2.close&&c.close>prev.close&&c.open>prev.open)out.push('THREE WHITE SOLDIERS');
  if(prev2.close>prev2.open&&prev.close<prev2.close&&c.close<prev.close&&c.open<prev.open)out.push('THREE BLACK CROWS');
 }
 return [...new Set(out)];
}
function candlePattern(c,prev,prev2){
 const patterns=detectCandlestickPatterns(c,prev,prev2);
 return patterns.find(p=>['MARUBOZU','PIN BAR','BULLISH ENGULFING','BEARISH ENGULFING','MORNING STAR','EVENING STAR','DOJI','INSIDE BAR'].includes(p))||patterns[0]||'NONE';
}
function getScore(){
 const m5=V.closed('5m'),m15=V.closed('15m'),h1=V.closed('1h'),cur=latest(m5),prior=m5.at(-2);
 const s15=V.structure('15m'),s5=V.structure('5m'),obs=V.orderBlocks('15m'),gaps=V.fvgs('15m');
 const day=V.previousDay(),asia=asiaRange(),sess=sessionState();
 const price=cur?.close,atr5=V.atr(m5),patterns=detectCandlestickPatterns(cur,prior,m5.at(-3)),pattern=candlePattern(cur,prior,m5.at(-3));
 const upper=cur?cur.high-Math.max(cur.open,cur.close):0,lower=cur?Math.min(cur.open,cur.close)-cur.low:0;
 const patternDirection=pattern==='MARUBOZU'?(cur.close>=cur.open?'BULLISH':'BEARISH'):pattern==='PIN BAR'?(lower>upper?'BULLISH':'BEARISH'):null;
 const activeObs=(obs||[]).filter(x=>!x.invalidated&&!x.mitigated);
 const activeFvgs=(gaps||[]).filter(x=>!x.invalidated&&!x.filled);
 const near=(z,p,dist)=>p>=z.low-dist&&p<=z.high+dist;
 const ob=activeObs.find(z=>near(z,price,0));
 const touches=ob?m15.filter(c=>c.time>ob.time&&c.low<=ob.high&&c.high>=ob.low).length:0;
 const volAvg=m5.slice(-21,-1).reduce((a,c)=>a+c.volume,0)/Math.max(1,m5.slice(-21,-1).length);
 const volSpike=!!cur&&volAvg>0&&cur.volume>=volAvg*1.5;
 const trend=s15?.bias==='BULLISH'||s15?.bias==='BEARISH';
 const aligned=trend&&s5?.bias===s15.bias;
 const fvg=activeFvgs.find(z=>Math.min(Math.abs(price-z.low),Math.abs(price-z.high),Math.abs(price-(z.low+z.high)/2))<=100);
 const levelHeld=!!day&&m15.slice(-12).some(c=>(c.high>=day.high&&c.low<=day.high&&c.close<day.high)||(c.low<=day.low&&c.high>=day.low&&c.close>day.low));
 const items=[
  ['M15 ICT order block',2,!!ob,ob?'Price inside active M15 order block':'No active M15 OB at price'],
  ['Two or more level touches',1,touches>=2,ob?touches+' touches since OB formed':'No active OB to test'],
  ['Volume spike',1,volSpike,volSpike?'M5 volume ≥ 1.5× 20-bar mean':'No qualifying M5 volume spike'],
  ['Pin Bar / Marubozu',2,pattern==='PIN BAR'||pattern==='MARUBOZU',pattern],
  ['M15 trend structure',1,trend,s15?.bias||'Unclear'],
  ['M15 / M5 alignment',1,aligned,aligned?'Timeframes agree':'Timeframes do not agree'],
  ['FVG within $100',1,!!fvg,fvg?'Nearby '+fvg.direction+' FVG':'No active M15 FVG within $100'],
  ['Peak session',1,sess.active,sess.name],
  ['Previous-day level holds',1,levelHeld,levelHeld?'PDH/PDL interaction detected':'No recent PDH/PDL hold']
 ];
 const raw=items.reduce((a,x)=>a+(x[2]?x[1]:0),0),score=raw*10/11;
 return {items,raw,score,eligible:score>=8,ob,fvg,pattern,patterns,patternDirection,atr5,day,asia,sess,trend:s15?.bias||'UNKNOWN',aligned,price};
}
function detectChartPatterns(structure,candles){
 const out=[];
 if(!structure?.ready||candles.length<30)return out;
 const hs=structure.highs.slice(-3),ls=structure.lows.slice(-3),last=candles.at(-1);
 const atr=V.atr(candles)||last.close*.002,tol=Math.max(atr*.22,last.close*.001);
 const slope=(a,b)=>(b.price-a.price)/Math.max(1,b.index-a.index);
 const push=(name,points,level,side)=>{
  const confirmed=Number.isFinite(level)&&(side==='up'?last.close>level:side==='down'?last.close<level:false);
  out.push({name,points,level,confirmed});
 };
 if(hs.length===3&&ls.length>=2){
  const [a,b,c]=hs;
  if(Math.abs(a.price-c.price)<=tol&&b.price>Math.max(a.price,c.price)+tol*.5){
   const n1=ls.find(p=>p.index>a.index&&p.index<b.index),n2=ls.find(p=>p.index>b.index&&p.index<c.index);
   if(n1&&n2)push('HEAD & SHOULDERS',[a,b,c],(n1.price+n2.price)/2,'down');
  }
  const sh=slope(hs[0],hs[2]),sl=slope(ls[0],ls.at(-1));
  if(Math.abs(sh)<tol/Math.max(1,hs[2].index-hs[0].index)&&sl>0)push('ASCENDING TRIANGLE',[hs[0],hs[2],ls[0],ls.at(-1)],hs.at(-1).price,'up');
  if(sh<0&&sl>0)push('SYMMETRICAL TRIANGLE',[hs[0],hs[2],ls[0],ls.at(-1)],null,null);
  if(sh>0&&sl>sh)push('RISING WEDGE',[hs[0],hs[2],ls[0],ls.at(-1)],null,null);
  if(sh<0&&sl<0&&sh<sl)push('FALLING WEDGE',[hs[0],hs[2],ls[0],ls.at(-1)],null,null);
  if(sh>0&&sl>0&&Math.abs(sh-sl)<Math.max(Math.abs(sh),Math.abs(sl))*.25)push('RISING CHANNEL',[hs[0],hs[2],ls[0],ls.at(-1)],null,null);
  if(sh<0&&sl<0&&Math.abs(sh-sl)<Math.max(Math.abs(sh),Math.abs(sl))*.25)push('FALLING CHANNEL',[hs[0],hs[2],ls[0],ls.at(-1)],null,null);
 }
 if(ls.length===3&&hs.length>=2){
  const [a,b,c]=ls;
  if(Math.abs(a.price-c.price)<=tol&&b.price<Math.min(a.price,c.price)-tol*.5){
   const n1=hs.find(p=>p.index>a.index&&p.index<b.index),n2=hs.find(p=>p.index>b.index&&p.index<c.index);
   if(n1&&n2)push('INVERSE HEAD & SHOULDERS',[a,b,c],(n1.price+n2.price)/2,'up');
  }
  const sh=slope(hs.at(-3)||hs[0],hs.at(-1)),sl=slope(ls[0],ls[2]);
  if(Math.abs(sl)<tol/Math.max(1,c.index-a.index)&&sh<0)push('DESCENDING TRIANGLE',[hs.at(-1),ls[0],ls[2]],ls.at(-1).price,'down');
 }
 if(candles.length>=24){
  const impulse=candles.slice(-24,-8),flag=candles.slice(-8);
  const impulseMove=impulse.at(-1).close-impulse[0].open;
  const flagHigh=Math.max(...flag.map(x=>x.high)),flagLow=Math.min(...flag.map(x=>x.low));
  const flagSlope=flag.at(-1).close-flag[0].close;
  if(impulseMove>atr*2.2&&flagSlope<0&&flagHigh-flagLow<Math.abs(impulseMove)*.65)push('BULL FLAG',[],flagHigh,'up');
  if(impulseMove<-atr*2.2&&flagSlope>0&&flagHigh-flagLow<Math.abs(impulseMove)*.65)push('BEAR FLAG',[],flagLow,'down');
 }
 return out.sort((a,b)=>Number(b.confirmed)-Number(a.confirmed));
}

function drawOverlay(o){
 const {ctx,data,width,height,low,high,y}=o,first=data[0]?.time,last=data.at(-1)?.time;
 if(!data.length)return;
 const closed=V.closed(V.tf()),lastClosed=closed.at(-1),lastPattern=detectCandlestickPatterns(lastClosed,closed.at(-2),closed.at(-3));
 if(lastClosed&&lastPattern.length){ctx.save();ctx.fillStyle='#70aaff';ctx.font='bold 10px system-ui';ctx.fillText('M5/M15 '+lastPattern.join(' · '),6,height-8);ctx.restore();}
 const x=t=>15+clamp((t-first)/Math.max(1,last-first),0,1)*(width-30);
 const zone=(z,label,color)=>{
  if(!z||z.high<low||z.low>high)return;
  const top=y(Math.min(high,z.high)),bottom=y(Math.max(low,z.low));
  const start=x(z.time||first);
  ctx.save();ctx.fillStyle=color;ctx.globalAlpha=.15;ctx.fillRect(start,top,width-start,Math.max(2,bottom-top));
  ctx.globalAlpha=.9;ctx.strokeStyle=color;ctx.lineWidth=1;ctx.strokeRect(start,top,width-start,Math.max(2,bottom-top));
  ctx.fillStyle=color;ctx.font='10px system-ui';ctx.fillText(label,Math.min(width-110,start+3),Math.max(11,top+11));ctx.restore();
 };
 const f=V.fvgs('15m')||[],b=V.orderBlocks('15m')||[];
 f.filter(z=>!z.invalidated&&!z.filled).slice(-4).forEach(z=>zone(z,'M15 '+z.direction+' FVG','#70aaff'));
 b.filter(z=>!z.invalidated&&!z.mitigated).slice(-4).forEach(z=>zone(z,'M15 '+z.direction+' OB','#f5bd55'));
 const d=V.previousDay();
 const line=(p,label,color,dash=[4,4])=>{
  if(!Number.isFinite(p)||p<low||p>high)return;
  ctx.save();ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(0,y(p));ctx.lineTo(width,y(p));ctx.stroke();
  ctx.setLineDash([]);ctx.fillStyle=color;ctx.font='10px system-ui';ctx.fillText(label+' '+money(p),5,Math.max(10,y(p)-4));ctx.restore();
 };
 if(d){line(d.high,'PDH','#ffbd59');line(d.low,'PDL','#ffbd59');}
 const a=asiaRange();if(a){line(a.high,'ASIA H','#70aaff',[2,3]);line(a.low,'ASIA L','#70aaff',[2,3]);}
 const s=V.structure(V.tf());
 if(s?.highs?.length>=2&&s?.lows?.length>=2){
  const trendline=(p1,p2,color)=>{
   const x1=x(p1.time),x2=x(p2.time);if(x2<=x1)return;
   const slope=(p2.price-p1.price)/(x2-x1),endPrice=p2.price+slope*(width-x2);
   ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.setLineDash([6,3]);ctx.beginPath();ctx.moveTo(x1,y(p1.price));ctx.lineTo(width,y(endPrice));ctx.stroke();ctx.restore();
  };
  trendline(s.lows.at(-2),s.lows.at(-1),'#35c98b');
  trendline(s.highs.at(-2),s.highs.at(-1),'#ff6878');
  const markPattern=(p1,p2,neck,label,color)=>{
   const xa=x(p1.time),xb=x(p2.time),ya=y(p1.price),yb=y(p2.price),yn=y(neck);
   ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(xa,ya);ctx.lineTo(xb,yb);ctx.stroke();
   ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(xa,yn);ctx.lineTo(width,yn);ctx.stroke();ctx.setLineDash([]);
   const confirmed=label==='DOUBLE TOP'?data.at(-1).close<neck:data.at(-1).close>neck;ctx.fillStyle=color;ctx.font='bold 10px system-ui';ctx.fillText(label+' · '+(confirmed?'CONFIRMED':'DEVELOPING'),Math.min(width-125,xb+4),Math.max(12,Math.min(ya,yb)-7));ctx.restore();
  };
  const hs=s.highs.slice(-2),ls=s.lows.slice(-2),tol=Math.max((V.atr(V.closed(V.tf()))||0)*.18,(data.at(-1).close||1)*.001);
  if(hs.length===2&&Math.abs(hs[0].price-hs[1].price)<=tol){
   const neckP=ls.filter(p=>p.index>hs[0].index&&p.index<hs[1].index).at(-1);
   if(neckP)markPattern(hs[0],hs[1],neckP.price,'DOUBLE TOP','#ff6878');
  }
  if(ls.length===2&&Math.abs(ls[0].price-ls[1].price)<=tol){
   const neckP=hs.filter(p=>p.index>ls[0].index&&p.index<ls[1].index).at(-1);
   if(neckP)markPattern(ls[0],ls[1],neckP.price,'DOUBLE BOTTOM','#35c98b');
  }
  const chartPatterns=detectChartPatterns(s,V.closed(V.tf()));
  chartPatterns.slice(0,3).forEach((p,i)=>{
   ctx.save();ctx.fillStyle=p.confirmed?'#35c98b':'#f5bd55';ctx.font='bold 10px system-ui';
   ctx.fillText(p.name+' · '+(p.confirmed?'BREAK CONFIRMED':'CANDIDATE'),6,14+i*13);ctx.restore();
   if(p.points?.length>=2){
    ctx.save();ctx.strokeStyle=p.confirmed?'#35c98b':'#f5bd55';ctx.lineWidth=1.5;ctx.setLineDash([5,3]);ctx.beginPath();
    p.points.forEach((pt,j)=>{const px=x(pt.time),py=y(pt.price);if(j===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);});
    ctx.stroke();ctx.restore();
   }
  });
 }
}
function render(){
 const q=getScore();
 $('v3ScoreValue').textContent=q.score.toFixed(1)+'/10';
 $('v3ScoreValue').className=q.eligible?'ok':'warn';
 $('v3ScoreRaw').textContent=q.raw+'/11 raw points · normalized × 10/11';
 $('v3Session').textContent=q.sess.name+' · SAST 11:00–16:00 / 15:30–18:30';
 $('v3Atr').textContent=q.atr5===null?'WAIT':money(q.atr5);
 $('v3Gate').textContent=q.eligible?'SCORE PASSED · MANUAL GATES REQUIRED':'WATCH ONLY · SCORE BELOW 8';
 $('v3Gate').className='pill '+(q.eligible?'ok':'warn');
 $('v3Checklist').innerHTML=q.items.map(a=>'<div class="event '+(a[2]?'goodline':'warningline')+'">'+(a[2]?'✓':'○')+' '+a[0]+' · '+a[1]+' pt · '+a[3]+'</div>').join('');
 $('v3Asia').textContent=q.asia?'High '+money(q.asia.high)+' · Low '+money(q.asia.low)+' · '+q.asia.count+' M5 candles':'Waiting for today’s Asian-session M5 candles (00:00–08:00 UTC)';
 const chartNames=detectChartPatterns(V.structure(V.tf()),V.closed(V.tf())).map(p=>p.name+(p.confirmed?' ✓':''));
 $('v3Patterns').textContent=(q.patterns?.length?q.patterns.join(' · '):'No named candle pattern')+' · '+(chartNames.join(' / ')||'No chart-pattern candidate')+' · M15 '+q.trend+' · M15/M5 '+(q.aligned?'ALIGNED':'NOT ALIGNED');
 $('v3Risk').textContent='Reference only: 0.01 BTC × $200 SL = $2.00 gross risk; $400 TP = $4.00 gross reward. Actual broker costs/execution may differ.';
}
window.drawPlaybookOverlay=drawOverlay;
window.IPALM_V3_score=getScore;
window.IPALM_V3_render=render;
setInterval(()=>{try{render()}catch(e){console.error('Playbook dashboard',e)}},3000);
render();
})();
