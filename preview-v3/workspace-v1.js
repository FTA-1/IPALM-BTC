/* IPALM Professional Workspace v1: manual planner, broker sizing, replay diagnostics. */
(function(){
'use strict';
const V=window.IPALM_V3,$=id=>document.getElementById(id),cfg=window.IPALM_WORKSPACE_CONFIG={bars:70,ob:true,fvg:true,levels:true,structure:true,patterns:true};
const style=document.createElement('style');
style.textContent='#proWorkspace .wg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#proWorkspace label{display:block;font-size:11px;color:#9aabc1;margin:5px 0}#proWorkspace input,#proWorkspace select{width:100%;min-width:0;background:#0d1726;color:#edf4ff;border:1px solid #355276;border-radius:8px;padding:9px}#proWorkspace .wr{background:#0d1726;border:1px solid #26364d;border-radius:9px;padding:9px;overflow-wrap:anywhere}#proWorkspace .wr b{display:block;margin-top:4px}#proWorkspace .wa{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}#proWorkspace button{background:#203653;color:#edf4ff;border:1px solid #355276;border-radius:9px;padding:9px;font-weight:650}#proWorkspace .wm{font-size:11px;color:#9aabc1}@media(max-width:380px){#proWorkspace .wg{grid-template-columns:1fr}}';
document.head.appendChild(style);
const html='<section class="card" id="proWorkspace"><div class="row"><b>PRO WORKSPACE · PLANNING & RESEARCH</b><span class="pill warn">MANUAL ONLY</span></div><p class="wm">No orders are sent. Broker contract specifications must be verified from the current Exness BTCUSD symbol specification.</p><hr><div class="section-title">1 · TRADE PLAN & BROKER RISK SIZING</div><div class="wg">'+
'<div><label>Broker / instrument</label><input id="wsBroker" value="Exness Standard · BTCUSD"></div><div><label>Account currency</label><input id="wsCurrency" value="USD" readonly></div>'+
'<div><label>Balance</label><input id="wsBalance" type="number" value="31" min="0" step=".01"></div><div><label>Risk per trade (%)</label><input id="wsRiskPct" type="number" value=".5" min=".01" max="3" step=".05"></div>'+
'<div><label>Entry (broker price)</label><input id="wsEntry" type="number" step="any"></div><div><label>Stop-loss</label><input id="wsStop" type="number" step="any"></div><div><label>Take-profit</label><input id="wsTarget" type="number" step="any"></div><div><label>Tick size (price units)</label><input id="wsTickSize" type="number" step="any" placeholder="Verify with Exness"></div>'+
'<div><label>Tick value per 1.00 lot (USD)</label><input id="wsTickValue" type="number" step="any" placeholder="Verify with Exness"></div><div><label>Minimum volume (lots)</label><input id="wsMinLot" type="number" value=".01" step="any"></div><div><label>Volume step (lots)</label><input id="wsLotStep" type="number" value=".01" step="any"></div><div><label>Maximum volume (optional)</label><input id="wsMaxLot" type="number" step="any"></div></div>'+
'<div class="wa"><button id="wsCalc">Calculate risk & lot size</button><button id="wsClear">Clear prices</button></div><div class="wg" style="margin-top:9px"><div class="wr"><span class="wm">Cash risk budget</span><b id="wsCash">—</b></div><div class="wr"><span class="wm">Calculated volume</span><b id="wsLots">—</b></div><div class="wr"><span class="wm">Estimated loss at SL</span><b id="wsLoss">—</b></div><div class="wr"><span class="wm">Reward : risk</span><b id="wsRR">—</b></div></div><div id="wsRiskMsg" class="wm" style="margin-top:8px">Sizing locked until broker tick size and tick value are supplied.</div>'+
'<hr><div class="section-title">2 · CONFIGURABLE CHART</div><div class="wg"><div><label>Visible candles</label><select id="wsBars"><option>50</option><option selected>70</option><option>100</option><option>150</option><option>250</option></select></div><div><label>Timeframe</label><select id="wsTF"><option value="5m">M5</option><option value="15m">M15</option><option value="1h">H1</option></select></div></div><div class="wa"><button data-layer="ob">OB ON</button><button data-layer="fvg">FVG ON</button><button data-layer="levels">LEVELS ON</button><button data-layer="structure">STRUCTURE ON</button><button data-layer="patterns">PATTERNS ON</button></div><p class="wm">Display controls only; hiding a drawing does not change strategy filters.</p>'+
'<hr><div class="section-title">3 · HISTORICAL REPLAY & FILTER DIAGNOSTICS</div><div class="wg"><div><label>Replay timeframe</label><select id="wsReplayTF"><option value="5m">M5</option><option value="15m">M15</option></select></div><div><label>Bars</label><select id="wsReplayBars"><option>100</option><option selected>200</option><option>300</option><option>1000</option><option>5000</option><option>10000</option><option value="all">ALL</option></select></div></div><div class="wa"><button id="wsReplay">Run causal replay diagnostics</button></div><div class="wg" style="margin-top:9px"><div class="wr"><span class="wm">Bars evaluated</span><b id="wsCount">—</b></div><div class="wr"><span class="wm">Score ≥8/10</span><b id="wsGate">—</b></div><div class="wr"><span class="wm">Mean score</span><b id="wsMean">—</b></div><div class="wr"><span class="wm">Confluence candidates</span><b id="wsCandidates">—</b></div></div><div id="wsFilters" class="wm" style="margin-top:8px">Replay not run. Uses available closed candles only; not a profitability test.</div>'+
'<hr><div class="section-title">4 · PERFORMANCE DIAGNOSTICS</div><div id="wsPerformance" class="wm">Reading local journal…</div><div class="wa"><button id="wsRefresh">Refresh performance</button></div><p class="wm">Manual outcomes are not broker-verified. Historical score frequency and recorded trade performance remain separate.</p></section>';
document.querySelector('main').insertAdjacentHTML('beforeend',html);
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
$('wsTF').value=$('tf').value;
const PREF_KEY='IPALM_WORKSPACE_PREFS_V1';
const prefIds=['wsBroker','wsBalance','wsRiskPct','wsEntry','wsStop','wsTarget','wsTickSize','wsTickValue','wsMinLot','wsLotStep','wsMaxLot','wsBars','wsTF','wsReplayTF','wsReplayBars'];
try{const saved=JSON.parse(localStorage.getItem(PREF_KEY)||'{}');prefIds.forEach(id=>{if(saved.values&&saved.values[id]!==undefined)$(id).value=saved.values[id];});if(saved.layers)Object.assign(cfg,saved.layers);}catch(e){console.warn('Workspace preferences could not be loaded',e);}
function savePrefs(){try{const values={};prefIds.forEach(id=>values[id]=$(id).value);const layers={};['ob','fvg','levels','structure','patterns'].forEach(k=>layers[k]=cfg[k]);localStorage.setItem(PREF_KEY,JSON.stringify({values,layers}));}catch(e){console.warn('Workspace preferences could not be saved',e);}}
prefIds.forEach(id=>$(id).addEventListener('change',savePrefs));
$('wsBars').value=$('wsBars').value||'70';
function redraw(){cfg.bars=Number($('wsBars').value)||70;if($('tf').value!==$('wsTF').value){$('tf').value=$('wsTF').value;$('tf').dispatchEvent(new Event('change'));}else if(window.IPALM_redrawChart)window.IPALM_redrawChart();}
$('wsBars').addEventListener('change',redraw);$('wsTF').addEventListener('change',redraw);
document.querySelectorAll('[data-layer]').forEach(b=>{const k=b.dataset.layer;b.textContent=k.toUpperCase()+(cfg[k]?' ON':' OFF');b.addEventListener('click',()=>{cfg[k]=!cfg[k];b.textContent=k.toUpperCase()+(cfg[k]?' ON':' OFF');savePrefs();if(window.IPALM_redrawChart)window.IPALM_redrawChart();});});
$('wsClear').onclick=()=>{['wsEntry','wsStop','wsTarget'].forEach(id=>$(id).value='');savePrefs();};
$('wsCalc').onclick=()=>{
 const bal=+$('wsBalance').value,pct=+$('wsRiskPct').value,e=+$('wsEntry').value,s=+$('wsStop').value,t=+$('wsTarget').value,ts=+$('wsTickSize').value,tv=+$('wsTickValue').value,min=+$('wsMinLot').value,step=+$('wsLotStep').value,max=+$('wsMaxLot').value;
 const buy=e>s,valid=[bal,pct,e,s,t,ts,tv,min,step].every(Number.isFinite)&&bal>0&&pct>0&&pct<=3&&e>0&&s>0&&t>0&&ts>0&&tv>0&&min>0&&step>0&&(buy?t>e&&s<e:t<e&&s>e);
 if(!valid){['wsCash','wsLots','wsLoss','wsRR'].forEach(id=>$(id).textContent='—');$('wsRiskMsg').textContent='Enter valid directional prices and broker-verified tick size + tick value. Missing contract data is never guessed.';return;}
 const budget=bal*pct/100,perLot=Math.abs(e-s)/ts*tv,raw=budget/perLot;
 let lots=Math.floor((Math.min(raw,Number.isFinite(max)&&max>0?max:raw)+1e-10)/step)*step;lots=Number(lots.toFixed(8));
 const rr=Math.abs(t-e)/Math.abs(e-s),loss=lots*perLot;
 $('wsCash').textContent='$'+fmt(budget);$('wsLots').textContent=lots>=min?String(lots)+' lots':'BELOW MINIMUM';$('wsLoss').textContent=lots>=min?'$'+fmt(loss):'Min lot exceeds budget';$('wsRR').textContent=rr.toFixed(2)+':1';
 $('wsRiskMsg').textContent=rr<2?'WARNING: reward:risk is below the strategy minimum of 2:1. This plan does not qualify.':lots<min?'No valid size: minimum volume exceeds risk budget. Never round up.':loss>budget+.005?'Warning: risk exceeds budget; recheck volume constraints.':'Estimated stop risk from entered broker tick value. Excludes spread, fees, slippage and margin. Confirm in Exness.';
};
function atr(a,n){if(a.length<n+1)return null;let z=0;for(let i=a.length-n;i<a.length;i++){const c=a[i],p=a[i-1];z+=Math.max(c.high-c.low,Math.abs(c.high-p.close),Math.abs(c.low-p.close));}return z/n;}
function bias(a){const h=[],l=[];for(let i=3;i<a.length-3;i++){let x=true,y=true;for(let j=i-3;j<=i+3;j++){if(i===j)continue;if(a[j].high>=a[i].high)x=false;if(a[j].low<=a[i].low)y=false;}if(x)h.push(a[i].high);if(y)l.push(a[i].low);}if(h.length<2||l.length<2)return'RANGE';return h.at(-1)>h.at(-2)&&l.at(-1)>l.at(-2)?'BULLISH':h.at(-1)<h.at(-2)&&l.at(-1)<l.at(-2)?'BEARISH':'RANGE';}
function pat(c){const r=c.high-c.low,b=Math.abs(c.close-c.open),u=c.high-Math.max(c.open,c.close),l=Math.min(c.open,c.close)-c.low;if(r&&b/r>=.88)return c.close>=c.open?'BULLISH':'BEARISH';if(r&&b/r<=.42&&Math.max(u,l)>=b*2.2)return l>u?'BULLISH':'BEARISH';return null;}
function evalBar(c5,c15,c1h){
 const c=c5.at(-1),b15=bias(c15),b5=bias(c5),b1h=bias(c1h),h1Aligned=b15!=='RANGE'&&b1h===b15,avg=c5.slice(-21,-1).reduce((s,x)=>s+x.volume,0)/20,vol=avg>0&&c.volume>=avg*1.5,p=pat(c),align=b15!=='RANGE'&&b15===b5;
 const prev=c15.slice(-8,-1).reverse().find(x=>b15==='BULLISH'?x.close<x.open:x.close>x.open);
 const ob=!!prev&&c.close>=prev.low&&c.close<=prev.high;
 const touches=!!prev&&c15.slice(-7).filter(x=>x.low<=prev.high&&x.high>=prev.low).length>=2;
 const fvg=c15.slice(-30).some((x,i,a)=>i>=2&&((a[i-2].high<a[i].low&&Math.abs(c.close-(a[i-2].high+a[i].low)/2)<=100)||(a[i-2].low>a[i].high&&Math.abs(c.close-(a[i-2].low+a[i].high)/2)<=100)));
 const d=new Date(c.time),mins=zone=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d);return Number(p.find(x=>x.type==='hour').value)*60+Number(p.find(x=>x.type==='minute').value);},session=(mins('Europe/London')>=540&&mins('Europe/London')<840)||(mins('America/New_York')>=510&&mins('America/New_York')<690);
 const day=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()),today=c15.filter(x=>x.time>=day),yesterday=c15.filter(x=>x.time>=day-86400000&&x.time<day);
 const hi=yesterday.length?Math.max(...yesterday.map(x=>x.high)):null,lo=yesterday.length?Math.min(...yesterday.map(x=>x.low)):null;
 const level=hi!==null&&today.slice(-12).some(x=>(x.high>=hi&&x.close<hi)||(x.low<=lo&&x.close>lo));
 const checks=[['M15 OB',2,ob],['OB retests',1,touches],['M5 volume',1,vol],['M5 candle',2,!!p],['M15 structure',1,b15!=='RANGE'],['MTF alignment',1,align],['M15 FVG',1,fvg],['Peak session',1,session],['PDH/PDL',1,level]];
 const raw=checks.reduce((n,x)=>n+(x[2]?x[1]:0),0);
 return{checks,score:raw*10/11,align,h1Aligned,pattern:p,b15,atr:atr(c5,14)};
}
$('wsReplay').onclick=async()=>{
 if(!V){$('wsFilters').textContent='Data bridge unavailable.';return;}
 const tf=$('wsReplayTF').value,n=+$('wsReplayBars').value,a5=window.IPALM_ARCHIVE?.m5||V.closed('5m'),a15=window.IPALM_ARCHIVE?.m15||V.closed('15m'),a1h=window.IPALM_ARCHIVE?.h1||V.closed('1h'),src=tf==='5m'?a5:a15;
 if(src.length<50){$('wsFilters').textContent='Insufficient closed candles. Reload history first.';return;}
 const bars=Number.isFinite(n)?src.slice(-n):src,tot=Array(10).fill(0),pass=Array(10).fill(0),scores=[];
 const h5=[],h15=[],h1=[];let i5=0,i15=0,i1=0,count=0,gate=0,confl=0;
 for(let bi=0;bi<bars.length;bi++){
  const bar=bars[bi],t=bar.closeTime||bar.time+(tf==='5m'?300000:900000);
  while(i5<a5.length&&(a5[i5].closeTime||a5[i5].time+300000)<=t){h5.push(a5[i5++]);if(h5.length>240)h5.shift();}
  while(i15<a15.length&&(a15[i15].closeTime||a15[i15].time+900000)<=t){h15.push(a15[i15++]);if(h15.length>240)h15.shift();}
  while(i1<a1h.length&&(a1h[i1].closeTime||a1h[i1].time+3600000)<=t){h1.push(a1h[i1++]);if(h1.length>240)h1.shift();}
  if(h5.length<30||h15.length<30||h1.length<30)continue;
  const r=evalBar(h5,h15,h1);count++;scores.push(r.score);r.checks.forEach((x,i)=>{tot[i]++;if(x[2])pass[i]++;});tot[9]++;if(r.h1Aligned)pass[9]++;
  if(r.score>=8)gate++;if(r.score>=8&&r.checks[0][2]&&r.checks[4][2]&&r.align&&r.h1Aligned&&r.pattern===r.b15&&r.atr!==null&&r.atr>=45)confl++;
  if(bi%1000===0){$('wsFilters').textContent='Replay processing '+bi.toLocaleString()+' / '+bars.length.toLocaleString()+' bars…';await new Promise(resolve=>setTimeout(resolve,0));}
 }
 const names=['M15 OB proxy','OB retests proxy','M5 volume','M5 candle','M15 structure','MTF alignment','M15 FVG','Peak session','PDH/PDL','H1 hard gate'];
 const rows=names.map((name,i)=>({name,rate:tot[i]?pass[i]/tot[i]*100:0,p:pass[i],n:tot[i]})).sort((a,b)=>a.rate-b.rate);
 $('wsCount').textContent=count;$('wsGate').textContent=gate+' ('+(count?(gate/count*100).toFixed(1):'0')+'%)';$('wsMean').textContent=scores.length?(scores.reduce((x,y)=>x+y,0)/scores.length).toFixed(2)+'/10':'—';$('wsCandidates').textContent=confl;
 $('wsFilters').innerHTML='<b>Filter pass rates · lowest first</b>'+rows.map(x=>'<div style="padding:5px 0;border-bottom:1px solid #26364d">'+x.name+': '+x.p+'/'+x.n+' passed · '+x.rate.toFixed(1)+'% pass · '+(100-x.rate).toFixed(1)+'% reject</div>').join('')+'<p>Available window: '+new Date(bars[0].time).toISOString()+' to '+new Date(bars.at(-1).time).toISOString()+'. This is a causal screening proxy, not a full historical trade simulation or profitability result.</p>';
};
async function performance(){
 const el=$('wsPerformance');try{if(typeof getAllSignals!=='function'){el.textContent='Journal API unavailable.';return;}
 const a=await getAllSignals(),done=a.filter(x=>['WIN','LOSS'].includes(x.outcome)).sort((x,y)=>(x.candleTime||x.createdAt)-(y.candleTime||y.createdAt));
 const w=done.filter(x=>x.outcome==='WIN'),l=done.filter(x=>x.outcome==='LOSS'),wr=done.length?w.length/done.length*100:null;
 const winR=w.reduce((s,x)=>s+Math.max(0,Number(x.plannedRR)||0),0),lossR=l.length,exp=done.length?(winR-lossR)/done.length:null,pf=lossR?winR/lossR:(winR?Infinity:null);
 let equity=0,peak=0,maxDD=0,streak=0,maxStreak=0;const bySession={};
 done.forEach(x=>{const r=x.outcome==='WIN'?Math.max(0,Number(x.plannedRR)||0):-1;equity+=r;peak=Math.max(peak,equity);maxDD=Math.max(maxDD,peak-equity);streak=x.outcome==='LOSS'?streak+1:0;maxStreak=Math.max(maxStreak,streak);const k=x.session||'UNSPECIFIED';bySession[k]=bySession[k]||{n:0,w:0};bySession[k].n++;if(x.outcome==='WIN')bySession[k].w++;});
 const sessions=Object.keys(bySession).map(k=>k+': '+bySession[k].w+'/'+bySession[k].n+' wins ('+(bySession[k].w/bySession[k].n*100).toFixed(1)+'%)').join(' · ');
 el.textContent=a.length+' records · '+done.length+' completed · '+(wr===null?'Win rate unavailable':wr.toFixed(1)+'% win rate')+' · '+(exp===null?'Expectancy unavailable':(exp>=0?'+':'')+exp.toFixed(2)+' modelled R/signal')+' · PF '+(pf===null?'—':pf===Infinity?'∞':pf.toFixed(2))+' · max drawdown '+maxDD.toFixed(2)+'R · max loss streak '+maxStreak+' · '+w.length+' wins / '+l.length+' losses. Sessions: '+(sessions||'not recorded')+'.';
 }catch(e){el.textContent='Journal read failed: '+e.message;}}
$('wsRefresh').onclick=performance;performance();
redraw();
})();