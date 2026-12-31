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
 const localMinutes=(zone)=>{
  const parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(t));
  const h=Number(parts.find(p=>p.type==='hour')?.value||0),m=Number(parts.find(p=>p.type==='minute')?.value||0);
  return h*60+m;
 };
 const lm=localMinutes('Europe/London'),nm=localMinutes('America/New_York');
 const london=lm>=540&&lm<840,ny=nm>=510&&nm<690;
 return {active:london||ny,name:london&&ny?'LONDON / NY OVERLAP':london?'LONDON PEAK':ny?'NEW YORK PEAK':'OUTSIDE PEAK'};
}
function asiaRange(){
 const bars=V.closed('5m'),now=Date.now(),d=new Date(now);
 const start=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());
 const a=bars.filter(c=>c.time>=start&&c.time<start+8*3600000);
 if(now<start+8*3600000||a.length<90)return null;
 return {high:Math.max(...a.map(c=>c.high)),low:Math.min(...a.map(c=>c.low)),count:a.length};
}
function candlePattern(c,prev){
 if(!c)return 'NONE';
 const r=c.high-c.low,b=Math.abs(c.close-c.open),up=c.close>=c.open;
 if(r>0&&b/r>=.88)return 'MARUBOZU';
 const upper=c.high-Math.max(c.open,c.close),lower=Math.min(c.open,c.close)-c.low;
 if(r>0&&Math.max(upper,lower)>=b*2.2&&b/r<=.42)return 'PIN BAR';
 if(prev&&c.high<=prev.high&&c.low>=prev.low)return 'INSIDE BAR';
 return 'NONE';
}
function getScore(){
 const m5=V.closed('5m'),m15=V.closed('15m'),h1=V.closed('1h'),cur=latest(m5),prior=m5.at(-2);
 const s15=V.structure('15m'),s5=V.structure('5m'),obs=V.orderBlocks('15m'),gaps=V.fvgs('15m');
 const day=V.previousDay(),asia=asiaRange(),sess=sessionState();
 const price=cur?.close,atr5=V.atr(m5),pattern=candlePattern(cur,prior);
 const upper=cur?cur.high-Math.max(cur.open,cur.close):0,lower=cur?Math.min(cur.open,cur.close)-cur.low:0;
 const patternDirection=pattern==='MARUBOZU'?(cur.close>=cur.open?'BULLISH':'BEARISH'):pattern==='PIN BAR'?(lower>upper?'BULLISH':'BEARISH'):null;
 const activeObs=(obs||[]).filter(x=>!x.invalidated&&!x.fullyMitigated);
 const activeFvgs=(gaps||[]).filter(x=>!x.invalidated&&!x.filled);
 const near=(z,p,dist)=>p>=z.low-dist&&p<=z.high+dist;
 const ob=activeObs.find(z=>z.direction===s15?.bias&&near(z,price,0));
 const touches=ob?ob.touchCount||0:0;
 const volAvg=m5.slice(-21,-1).reduce((a,c)=>a+c.volume,0)/Math.max(1,m5.slice(-21,-1).length);
 const volSpike=!!cur&&volAvg>0&&cur.volume>=volAvg*1.5;
 const trend=s15?.bias==='BULLISH'||s15?.bias==='BEARISH';
 const aligned=trend&&s5?.bias===s15.bias;
 const fvg=activeFvgs.find(z=>z.direction===s15?.bias&&Math.min(Math.abs(price-z.low),Math.abs(price-z.high),Math.abs(price-(z.low+z.high)/2))<=100);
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
 return {items,raw,score,eligible:score>=8,ob,fvg,pattern,patternDirection,atr5,day,asia,sess,trend:s15?.bias||'UNKNOWN',aligned,price};
}
function drawOverlay(o){
 const {ctx,data,width,height,low,high,y,plotLeft=62,plotRight=width-88,step}=o;if(!data.length)return;
 const first=data[0].time,last=data.at(-1).time,barStep=step||((plotRight-plotLeft)/(data.length+Math.max(8,Math.round(data.length*.8)))),x=t=>plotLeft+barStep*.5+clamp((t-first)/Math.max(1,last-first),0,1)*(data.length-1)*barStep;
 const visible=p=>p&&p.time>=first&&p.time<=last;
 const zone=(z,label,color)=>{
  if(!z||z.high<low||z.low>high)return;
  const top=y(Math.min(high,z.high)),bottom=y(Math.max(low,z.low)),sx=x(Math.max(first,z.time||first));
  ctx.save();ctx.fillStyle=color;ctx.globalAlpha=.13;ctx.fillRect(sx,top,Math.max(0,plotRight-sx),Math.max(2,bottom-top));
  ctx.globalAlpha=.85;ctx.strokeStyle=color;ctx.lineWidth=1;ctx.strokeRect(sx,top,Math.max(0,plotRight-sx),Math.max(2,bottom-top));
  ctx.globalAlpha=1;ctx.fillStyle=color;ctx.font='bold 10px system-ui';ctx.fillText(label,Math.min(plotRight-78,sx+4),Math.max(12,top+11));ctx.restore();
 };
 const line=(p,label,color,dash=[4,4])=>{
  if(!Number.isFinite(p)||p<low||p>high)return;
  ctx.save();ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(plotLeft,y(p));ctx.lineTo(plotRight,y(p));ctx.stroke();
  ctx.setLineDash([]);ctx.fillStyle=color;ctx.font='bold 10px system-ui';ctx.fillText(label+' '+money(p),5,Math.max(11,y(p)-4));ctx.restore();
 };
 const cfg=window.IPALM_WORKSPACE_CONFIG||{},selected=V.tf(),intervals=selected==='15m'?['15m']:['15m',selected],seen=new Set();
 intervals.forEach(interval=>{
  const f=V.fvgs(interval)||[],blocks=V.orderBlocks(interval)||[];
  const current=data.at(-1).close,atrNow=V.atr(V.closed(selected))||0,near=Math.max(atrNow*1.8,current*.0012);
  const nearest=(items)=>items.filter(z=>!z.invalidated&&!z.filled&&!z.fullyMitigated)
   .map(z=>({...z,distance:Math.min(Math.abs(current-z.low),Math.abs(current-z.high),Math.abs(current-(z.low+z.high)/2))}))
   .filter(z=>z.distance<=near).sort((a,b)=>a.distance-b.distance).slice(0,1);
  (cfg.fvg!==false?nearest(f):[]).forEach(z=>{const k='F'+interval+z.time+z.low+z.high;if(seen.has(k))return;seen.add(k);zone(z,interval.toUpperCase()+' FVG','#70aaff');});
  (cfg.ob!==false?nearest(blocks):[]).forEach(z=>{const k='O'+interval+z.time+z.low+z.high;if(seen.has(k))return;seen.add(k);zone(z,interval.toUpperCase()+' OB','#f5bd55');});
 });
 if(cfg.levels!==false){
 const m5=V.closed('5m'),d=V.previousDay();
 if(d){
  const nextDay=d.time+86400000,highTaken=m5.some(c=>c.time>=nextDay&&c.high>d.high),lowTaken=m5.some(c=>c.time>=nextDay&&c.low<d.low);
  if(!highTaken)line(d.high,'PDH','#ffbd59');
  if(!lowTaken)line(d.low,'PDL','#ffbd59');
 }
 const a=asiaRange();
 if(a){
  const today=Date.UTC(new Date().getUTCFullYear(),new Date().getUTCMonth(),new Date().getUTCDate()),afterAsia=m5.filter(c=>c.time>=today+8*3600000);
  if(!afterAsia.some(c=>c.high>a.high))line(a.high,'ASIA H','#70aaff',[2,3]);
  if(!afterAsia.some(c=>c.low<a.low))line(a.low,'ASIA L','#70aaff',[2,3]);
 }
}
 let highs=[],lows=[];if(cfg.structure!==false){const s=V.structure(selected);highs=(s?.highs||[]).filter(visible);lows=(s?.lows||[]).filter(visible);
 const trendline=(points,color,label)=>{
  if(points.length<2)return;const p1=points.at(-2),p2=points.at(-1),x1=x(p1.time),x2=x(p2.time);if(x2<=x1)return;
  const slope=(p2.price-p1.price)/(x2-x1),endPrice=p2.price+slope*(plotRight-x2);
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=1.7;ctx.setLineDash([6,3]);ctx.beginPath();ctx.moveTo(x1,y(p1.price));ctx.lineTo(plotRight,y(endPrice));ctx.stroke();
  ctx.setLineDash([]);ctx.fillStyle=color;ctx.font='bold 10px system-ui';ctx.fillText(label,Math.min(plotRight-72,x2+4),Math.max(12,Math.min(height-8,y(p2.price)-7)));ctx.restore();
 };
 trendline(lows,'#35c98b','RISING SUPPORT');trendline(highs,'#ff6878','FALLING RESISTANCE');
 [...highs.slice(-1),...lows.slice(-1)].forEach(p=>{
  if(p.price<low||p.price>high)return;const isHigh=highs.includes(p),px=x(p.time),py=y(p.price);
  ctx.save();ctx.fillStyle=isHigh?'#ff8b96':'#55dfa6';ctx.beginPath();ctx.arc(px,py,3,0,Math.PI*2);ctx.fill();
  ctx.font='bold 9px system-ui';ctx.fillText(p.type,Math.min(plotRight-24,px+4),Math.max(10,py+(isHigh?-7:12)));ctx.restore();
 });
 (s?.events||[]).filter(e=>e.time>=first&&e.time<=last).slice(-1).forEach(e=>{
  const py=y(e.price);if(py<0||py>height)return;ctx.save();ctx.strokeStyle=e.direction==='BULLISH'?'#35c98b':'#ff6878';
  ctx.setLineDash([2,4]);ctx.beginPath();ctx.moveTo(x(e.time),py);ctx.lineTo(plotRight,py);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=ctx.strokeStyle;ctx.font='bold 10px system-ui';ctx.fillText(e.kind,Math.min(plotRight-110,x(e.time)+4),Math.max(11,py-5));ctx.restore();
 });
 }
 if(cfg.patterns!==false){const tol=Math.max((V.atr(V.closed(selected))||0)*.18,(data.at(-1).close||1)*.001);
 const mark=(p1,p2,neck,label,color)=>{
  const xa=x(p1.time),xb=x(p2.time),ya=y(p1.price),yb=y(p2.price),yn=y(neck);
  ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(xa,ya);ctx.lineTo(xb,yb);ctx.stroke();
  ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(xa,yn);ctx.lineTo(plotRight,yn);ctx.stroke();ctx.setLineDash([]);
  const confirmed=label==='DOUBLE TOP'?data.at(-1).close<neck:data.at(-1).close>neck;if(!confirmed)return;
  ctx.fillStyle=color;ctx.font='bold 10px system-ui';ctx.fillText(label+' · '+(confirmed?'CONFIRMED':'DEVELOPING'),Math.min(plotRight-140,xb+4),Math.max(12,Math.min(ya,yb)-7));ctx.restore();
 };
 const hs=highs.slice(-2),ls=lows.slice(-2);
 if(hs.length===2&&Math.abs(hs[0].price-hs[1].price)<=tol){const n=lows.filter(p=>p.time>hs[0].time&&p.time<hs[1].time).at(-1);if(n)mark(hs[0],hs[1],n.price,'DOUBLE TOP','#ff6878');}
 if(ls.length===2&&Math.abs(ls[0].price-ls[1].price)<=tol){const n=highs.filter(p=>p.time>ls[0].time&&p.time<ls[1].time).at(-1);if(n)mark(ls[0],ls[1],n.price,'DOUBLE BOTTOM','#35c98b');}
 }}
function render(){
 const q=getScore(),box=$('playbookV3');if(!box)return;
 $('v3ScoreValue').textContent=q.score.toFixed(1)+'/10';
 $('v3ScoreValue').className=q.eligible?'ok':'warn';
 $('v3ScoreRaw').textContent=q.raw+'/11 raw points · normalized × 10/11';
 $('v3Session').textContent=q.sess.name+' · London 09:00–14:00 / New York 08:30–11:30 local (DST-aware)';
 $('v3Atr').textContent=q.atr5===null?'WAIT':money(q.atr5);
 $('v3Gate').textContent=q.eligible?'SCORE PASSED · MANUAL GATES REQUIRED':'WATCH ONLY · SCORE BELOW 8';
 $('v3Gate').className='pill '+(q.eligible?'ok':'warn');
 $('v3Checklist').innerHTML=q.items.map(a=>'<div class="event '+(a[2]?'goodline':'warningline')+'">'+(a[2]?'✓':'○')+' '+a[0]+' · '+a[1]+' pt · '+a[3]+'</div>').join('');
 $('v3Asia').textContent=q.asia?'High '+money(q.asia.high)+' · Low '+money(q.asia.low)+' · '+q.asia.count+' M5 candles':'Waiting for today’s Asian-session M5 candles (00:00–08:00 UTC)';
 $('v3Patterns').textContent=q.pattern+' · M15 trend '+q.trend+' · M15/M5 '+(q.aligned?'ALIGNED':'NOT ALIGNED');
 $('v3Risk').textContent='Binance BTCUSDT USDⓈ-M linear sizing is in the PRO WORKSPACE. Quantity uses live exchange filters, stop distance and USDT risk budget; fees, funding, slippage and liquidation margin remain additional checks.';
}
window.drawPlaybookOverlay=drawOverlay;
window.IPALM_V3_score=getScore;
window.IPALM_V3_render=render;
setInterval(()=>{try{render()}catch(e){console.error('Playbook dashboard',e)}},3000);
render();
if(window.IPALM_redrawChart)window.IPALM_redrawChart();
})();
