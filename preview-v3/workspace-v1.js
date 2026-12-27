/* IPALM Professional Workspace v1: manual planner, broker sizing, replay diagnostics. */
(function(){
'use strict';
const V=window.IPALM_V3,$=id=>document.getElementById(id),cfg=window.IPALM_WORKSPACE_CONFIG={bars:70,ob:true,fvg:true,levels:true,structure:true,patterns:true};
const style=document.createElement('style');
style.textContent='#proWorkspace .wg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#proWorkspace label{display:block;font-size:11px;color:#9aabc1;margin:5px 0}#proWorkspace input,#proWorkspace select{width:100%;min-width:0;background:#0d1726;color:#edf4ff;border:1px solid #355276;border-radius:8px;padding:9px}#proWorkspace .wr{background:#0d1726;border:1px solid #26364d;border-radius:9px;padding:9px;overflow-wrap:anywhere}#proWorkspace .wr b{display:block;margin-top:4px}#proWorkspace .wa{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}#proWorkspace button{background:#203653;color:#edf4ff;border:1px solid #355276;border-radius:9px;padding:9px;font-weight:650}#proWorkspace .wm{font-size:11px;color:#9aabc1}@media(max-width:380px){#proWorkspace .wg{grid-template-columns:1fr}}';
document.head.appendChild(style);
const html='<section class="card" id="proWorkspace"><div class="row"><b>PRO WORKSPACE · PLANNING & RESEARCH</b><span class="pill warn">MANUAL ONLY</span></div><p class="wm">Binance USDⓈ-M BTCUSDT perpetual sizing. Linear P&L: BTC quantity × price movement. Exchange filters are fetched live (quantity step/minimum, minimum notional and price tick). Binance BTCUSDT leverage is capped at 125×, not 400×. Leverage affects margin, not stop-loss risk.</p><hr><div class="section-title">1 · TRADE PLAN & BROKER RISK SIZING</div><div class="wg">'+
'<div><label>Instrument</label><input id="wsBroker" value="BINANCE BTCUSDT PERPETUAL" readonly></div><div><label>Settlement currency</label><input id="wsCurrency" value="USDT" readonly></div>'+
'<div><label>Balance</label><input id="wsBalance" type="number" value="31" min="0" step=".01"></div><div><label>Risk per trade (%)</label><input id="wsRiskPct" type="number" value="3" min=".01" max="3" step=".1"></div>'+
'<div><label>Entry (Binance price)</label><input id="wsEntry" type="number" step="any"></div><div><label>Stop-loss</label><input id="wsStop" type="number" step="any"></div><div><label>Take-profit</label><input id="wsTarget" type="number" step="any"></div><div><label>Leverage (Binance max 125×)</label><input id="wsLeverage" type="number" value="125" min="1" max="125" step="1"></div><div><label>Binance price tick</label><input id="wsTickSize" type="number" value="0.10" readonly></div><div><label>Binance quantity step</label><input id="wsLotStep" type="number" value="0.001" readonly></div><div><label>Minimum quantity (BTC)</label><input id="wsMinLot" type="number" value="0.001" readonly></div><div><label>Minimum notional (USDT)</label><input id="wsMinNotional" type="number" value="50" readonly></div></div>'+
'<div class="wa"><button id="wsUseLivePrice">Use live Futures price</button><button id="wsCalc">Calculate risk & lot size</button><button id="wsClear">Clear prices</button></div><div class="wg" style="margin-top:9px"><div class="wr"><span class="wm">Cash risk budget</span><b id="wsCash">—</b></div><div class="wr"><span class="wm">Calculated volume</span><b id="wsLots">—</b></div><div class="wr"><span class="wm">Estimated loss at SL</span><b id="wsLoss">—</b></div><div class="wr"><span class="wm">Minimum exchange size risk</span><b id="wsMinRisk">—</b></div><div class="wr"><span class="wm">Reward : risk</span><b id="wsRR">—</b></div></div><div id="wsRiskMsg" class="wm" style="margin-top:8px">Loading current Binance BTCUSDT perpetual contract filters…</div>'+
'<hr><div class="section-title">2 · CONFIGURABLE CHART</div><div class="wg"><div><label>Visible candles</label><select id="wsBars"><option>50</option><option selected>70</option><option>100</option><option>150</option><option>250</option></select></div><div><label>Timeframe</label><select id="wsTF"><option value="5m">M5</option><option value="15m">M15</option><option value="1h">H1</option></select></div></div><div class="wa"><button data-layer="ob">OB ON</button><button data-layer="fvg">FVG ON</button><button data-layer="levels">LEVELS ON</button><button data-layer="structure">STRUCTURE ON</button><button data-layer="patterns">PATTERNS ON</button></div><p class="wm">Display controls only; hiding a drawing does not change strategy filters.</p>'+
'<hr><div class="section-title">3 · RECENT FUTURES CANDLE REPLAY & FILTER DIAGNOSTICS</div><p class="wm">Uses only currently loaded Binance USDⓈ-M Futures candles (up to 300 per timeframe). The 2026 archive is paused; this is not a full-year backtest.</p><div class="wg"><div><label>Replay timeframe</label><select id="wsReplayTF"><option value="5m">M5</option><option value="15m">M15</option></select></div><div><label>Bars from loaded window</label><select id="wsReplayBars"><option>100</option><option selected>200</option><option>300</option><option value="all">ALL LOADED</option></select></div></div><div class="wa"><button id="wsReplay">Run causal replay diagnostics</button></div><div class="wg" style="margin-top:9px"><div class="wr"><span class="wm">Bars evaluated</span><b id="wsCount">—</b></div><div class="wr"><span class="wm">Score ≥8/10</span><b id="wsGate">—</b></div><div class="wr"><span class="wm">Mean score</span><b id="wsMean">—</b></div><div class="wr"><span class="wm">Full-rule candidates</span><b id="wsCandidates">—</b></div></div><div id="wsFilters" class="wm" style="margin-top:8px">Replay not run. Uses available closed candles only; not a profitability test.</div>'+
'<hr><div class="section-title">4 · PERFORMANCE DIAGNOSTICS</div><div id="wsPerformance" class="wm">Reading local journal…</div><div class="wa"><button id="wsRefresh">Refresh performance</button></div><p class="wm">Manual outcomes are not broker-verified. Historical score frequency and recorded trade performance remain separate.</p></section>';
document.querySelector('main').insertAdjacentHTML('beforeend',html);
const fmt=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
let filtersVerified=false;
async function refreshBinanceContractFilters(){
 try{
  const response=await fetch('https://fapi.binance.com/fapi/v1/exchangeInfo',{cache:'no-store'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const data=await response.json(),symbol=data.symbols?.find(x=>x.symbol==='BTCUSDT'&&x.contractType==='PERPETUAL');
  if(!symbol)throw new Error('BTCUSDT perpetual not listed');
  const lot=symbol.filters.find(x=>x.filterType==='LOT_SIZE'),marketLot=symbol.filters.find(x=>x.filterType==='MARKET_LOT_SIZE'),notional=symbol.filters.find(x=>x.filterType==='MIN_NOTIONAL'),price=symbol.filters.find(x=>x.filterType==='PRICE_FILTER');
  if(!lot||!notional||!price)throw new Error('Required Binance filters missing');
  const step=Math.max(Number(lot.stepSize),Number(marketLot?.stepSize||0)),minQty=Math.max(Number(lot.minQty),Number(marketLot?.minQty||0)),minNotional=Number(notional.notional||notional.minNotional);
  $('wsLotStep').value=step;$('wsMinLot').value=minQty;$('wsMinNotional').value=minNotional;$('wsTickSize').value=price.tickSize;
  filtersVerified=true;
  $('wsRiskMsg').textContent='Live Futures filters · tick '+price.tickSize+' · market step '+step+' BTC · minimum quantity '+minQty+' BTC · minimum notional '+minNotional+' USDT. Binance BTCUSDT leverage maximum is 125×, not 400×.';
 }catch(error){$('wsRiskMsg').textContent='Using last verified Binance BTCUSDT perpetual defaults (0.001 BTC step/minimum, 50 USDT notional, 0.10 price tick). Live filter refresh failed: '+error.message;}
}
refreshBinanceContractFilters();
$('wsUseLivePrice').onclick=()=>{const live=Number(V?.price?.());if(Number.isFinite(live)&&live>0){$('wsEntry').value=live.toFixed(2);savePrefs();$('wsCalc').click();}else $('wsRiskMsg').textContent='No fresh Binance Futures ticker is available yet.';};
$('wsTF').value=$('tf').value;
const PREF_KEY='IPALM_WORKSPACE_PREFS_V2_FUTURES';
const prefIds=['wsBroker','wsBalance','wsRiskPct','wsEntry','wsStop','wsTarget','wsLeverage','wsBars','wsTF','wsReplayTF','wsReplayBars'];
try{const saved=JSON.parse(localStorage.getItem(PREF_KEY)||'{}');prefIds.forEach(id=>{if(saved.values&&saved.values[id]!==undefined)$(id).value=saved.values[id];});if(saved.layers)Object.assign(cfg,saved.layers);}catch(e){console.warn('Workspace preferences could not be loaded',e);}
if(Number($('wsLeverage').value)>125)$('wsLeverage').value='125';
function savePrefs(){try{const values={};prefIds.forEach(id=>values[id]=$(id).value);const layers={};['ob','fvg','levels','structure','patterns'].forEach(k=>layers[k]=cfg[k]);localStorage.setItem(PREF_KEY,JSON.stringify({values,layers}));}catch(e){console.warn('Workspace preferences could not be saved',e);}}
prefIds.forEach(id=>$(id).addEventListener('change',savePrefs));
$('wsBars').value=$('wsBars').value||'70';
function redraw(){cfg.bars=Number($('wsBars').value)||70;if($('tf').value!==$('wsTF').value){$('tf').value=$('wsTF').value;$('tf').dispatchEvent(new Event('change'));}else if(window.IPALM_redrawChart)window.IPALM_redrawChart();}
$('wsBars').addEventListener('change',redraw);$('wsTF').addEventListener('change',redraw);
document.querySelectorAll('[data-layer]').forEach(b=>{const k=b.dataset.layer;b.textContent=k.toUpperCase()+(cfg[k]?' ON':' OFF');b.addEventListener('click',()=>{cfg[k]=!cfg[k];b.textContent=k.toUpperCase()+(cfg[k]?' ON':' OFF');savePrefs();if(window.IPALM_redrawChart)window.IPALM_redrawChart();});});
$('wsClear').onclick=()=>{['wsEntry','wsStop','wsTarget'].forEach(id=>$(id).value='');savePrefs();};
$('wsCalc').onclick=()=>{
 if(!filtersVerified){['wsCash','wsLots','wsLoss','wsRR','wsMinRisk'].forEach(id=>$(id).textContent='—');$('wsRiskMsg').textContent='REJECTED: live Binance Futures exchange filters are unavailable. Refresh the page or retry the filter request before sizing.';return;}
 const bal=+$('wsBalance').value,pct=+$('wsRiskPct').value,e=+$('wsEntry').value,s=+$('wsStop').value,t=+$('wsTarget').value,lev=+$('wsLeverage').value;
 const step=+$('wsLotStep').value,minQty=+$('wsMinLot').value,minNotional=+$('wsMinNotional').value,buy=e>s;
 const valid=[bal,pct,e,s,t,lev].every(Number.isFinite)&&bal>0&&pct>0&&pct<=3&&e>0&&s>0&&t>0&&lev>=1&&lev<=125&&step>0&&minQty>0&&minNotional>0&&(buy?t>e&&s<e:t<e&&s>e);
 if(!valid){['wsCash','wsLots','wsLoss','wsRR','wsMinRisk'].forEach(id=>$(id).textContent='—');$('wsRiskMsg').textContent='Enter valid BTCUSDT entry, stop and target. Risk must be 0.01–3%; leverage is used only for approximate margin.';return;}
 const budget=bal*pct/100,stopDistance=Math.abs(e-s),rewardDistance=Math.abs(t-e),rr=rewardDistance/stopDistance;
 if(rr<2){['wsCash','wsLots','wsLoss'].forEach(id=>$(id).textContent='—');$('wsRR').textContent=rr.toFixed(2)+':1';$('wsRiskMsg').textContent='REJECTED: minimum reward-to-risk is 2:1. No quantity is approved.';return;}
 const rawQty=budget/stopDistance,qty=Math.floor((rawQty+1e-12)/step)*step,notional=qty*e,loss=qty*stopDistance,margin=notional/lev;
 const minByNotional=Math.ceil((minNotional/e)/step-1e-12)*step,minValidQty=Math.max(minQty,minByNotional),minLoss=minValidQty*stopDistance,minRiskPct=minLoss/bal*100;
 $('wsCash').textContent=budget.toFixed(4)+' USDT';$('wsRR').textContent=rr.toFixed(2)+':1';
 $('wsMinRisk').textContent=minValidQty.toFixed(3)+' BTC · '+minLoss.toFixed(4)+' USDT ('+minRiskPct.toFixed(2)+'%)';
 if(qty<minQty||notional<minNotional){$('wsLots').textContent='NO VALID SIZE';$('wsLoss').textContent='—';$('wsRiskMsg').textContent='REJECTED: your risk budget permits '+rawQty.toFixed(6)+' BTC. Smallest exchange-valid size is '+minValidQty.toFixed(3)+' BTC and risks '+minLoss.toFixed(4)+' USDT ('+minRiskPct.toFixed(2)+'% of wallet), above your '+pct.toFixed(2)+'% risk cap. Never round quantity up. Binance BTCUSDT leverage cannot be set to 400×; published maximum is 125×.';return;}
 $('wsLots').textContent=qty.toFixed(3)+' BTC';$('wsLoss').textContent=loss.toFixed(4)+' USDT';
 $('wsRiskMsg').textContent='VALID SIZE · approx. initial margin '+margin.toFixed(2)+' USDT at '+lev+'×. Linear USDT-M P&L estimate; excludes fees, funding, spread, slippage, liquidation buffer and maintenance margin. Binance maximum is 125×, not 400×. Confirm account-specific leverage and margin in Binance before any order.';
};
function atr(a,n){if(a.length<n+1)return null;let z=0;for(let i=a.length-n;i<a.length;i++){const c=a[i],p=a[i-1];z+=Math.max(c.high-c.low,Math.abs(c.high-p.close),Math.abs(c.low-p.close));}return z/n;}
function bias(a){const h=[],l=[];for(let i=3;i<a.length-3;i++){let x=true,y=true;for(let j=i-3;j<=i+3;j++){if(i===j)continue;if(a[j].high>=a[i].high)x=false;if(a[j].low<=a[i].low)y=false;}if(x)h.push(a[i].high);if(y)l.push(a[i].low);}if(h.length<2||l.length<2)return'RANGE';return h.at(-1)>h.at(-2)&&l.at(-1)>l.at(-2)?'BULLISH':h.at(-1)<h.at(-2)&&l.at(-1)<l.at(-2)?'BEARISH':'RANGE';}
function pat(c){const r=c.high-c.low,b=Math.abs(c.close-c.open),u=c.high-Math.max(c.open,c.close),l=Math.min(c.open,c.close)-c.low;if(r&&b/r>=.88)return c.close>=c.open?'BULLISH':'BEARISH';if(r&&b/r<=.42&&Math.max(u,l)>=b*2.2)return l>u?'BULLISH':'BEARISH';return null;}
function evalBar(c5,c15,c1h){
 const te=window.IPALM_TECHNICAL_ENGINE;
 if(!te?.analyseBars)throw new Error('Technical Engine v2 is not loaded; replay is blocked.');
 const x5=te.analyseBars(c5,'5m'),x15=te.analyseBars(c15,'15m'),x1=te.analyseBars(c1h,'1h');
 const c=c5.at(-1),price=c?.close,b15=x15.structure.bias,b5=x5.structure.bias,b1h=x1.structure.bias;
 const h1Aligned=b15!=='RANGE / UNCLEAR'&&b1h===b15,align=b15!=='RANGE / UNCLEAR'&&b15===b5;
 const avg=c5.slice(-21,-1).reduce((s,x)=>s+x.volume,0)/Math.max(1,c5.slice(-21,-1).length),vol=avg>0&&c.volume>=avg*1.5;
 const pattern=x5.candlePatterns.filter(p=>p.name.includes('MARUBOZU')||p.name.includes('PIN BAR')).at(-1)||null;
 const patternName=pattern?.name||'NONE',patternDirection=pattern?.direction||null;
 const ob=x15.orderBlocks.find(z=>z.active&&z.direction===b15&&price>=z.low&&price<=z.high)||null;
 const touches=!!ob&&ob.touchCount>=2;
 const fvg=x15.fvgs.find(z=>!z.invalidated&&!z.filled&&z.direction===b15&&Math.min(Math.abs(price-z.low),Math.abs(price-z.high),Math.abs(price-z.mid))<=100)||null;
 const d=new Date(c.time),day=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());
 const yesterday=c15.filter(x=>x.time>=day-86400000&&x.time<day),today=c15.filter(x=>x.time>=day&&x.time<=c.time);
 const hi=yesterday.length?Math.max(...yesterday.map(x=>x.high)):null,lo=yesterday.length?Math.min(...yesterday.map(x=>x.low)):null;
 const level=hi!==null&&today.slice(-12).some(x=>(x.high>=hi&&x.close<hi)||(x.low<=lo&&x.close>lo));
 const mins=zone=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d);return Number(p.find(x=>x.type==='hour').value)*60+Number(p.find(x=>x.type==='minute').value);};
 const session=(mins('Europe/London')>=540&&mins('Europe/London')<840)||(mins('America/New_York')>=510&&mins('America/New_York')<690);
 const atr5=atr(c5,14),recentSweep=x15.liquidity.sweeps.some(x=>x.sweep&&x.sweep.time>=c15.at(-1).time-6*900000&&x.side===(b15==='BULLISH'?'LOW':'HIGH'));
 const recentM15Event=x15.structure.latestEvent?.direction===b15&&x15.structure.latestEvent.index>=c15.length-6;
 const recentM5Event=x5.structure.latestEvent?.direction===b15&&x5.structure.latestEvent.index>=c5.length-6;
 const m5Zone=x5.orderBlocks.some(z=>z.active&&z.direction===b15&&price>=z.low&&price<=z.high)||x5.fvgs.some(z=>!z.invalidated&&!z.filled&&z.direction===b15&&price>=z.low&&price<=z.high);
 const checks=[['M15 displacement+BOS OB',2,!!ob],['OB retests',1,touches],['M5 volume',1,vol],['M5 Pin Bar / Marubozu',2,!!pattern],['M15 structure',1,b15==='BULLISH'||b15==='BEARISH'],['MTF alignment',1,align],['M15 directional FVG',1,!!fvg],['Peak session',1,session],['PDH/PDL rejection',1,level]];
 const hardChecks=[['H1 directional agreement',h1Aligned],['M15 liquidity sweep',recentSweep],['Recent M15 BOS / CHoCH',recentM15Event],['Recent M5 BOS / CHoCH',recentM5Event],['M5 same-direction FVG / OB',m5Zone],['M5 ATR minimum',atr5!==null&&atr5>=45],['London / NY session',session],['M5 pattern direction agrees',!!patternDirection&&patternDirection===b15]];
 const raw=checks.reduce((n,x)=>n+(x[2]?x[1]:0),0);
 return{checks,hardChecks,score:raw*10/11,align,h1Aligned,pattern:patternName,patternDirection,b15,atr:atr5,ob,fvg,session,allHardGates:hardChecks.every(x=>x[1]),chartPatterns:x15.chartPatterns};
}
$('wsReplay').onclick=async()=>{
 if(!V){$('wsFilters').textContent='Data bridge unavailable.';return;}
 const tf=$('wsReplayTF').value,n=+$('wsReplayBars').value,a5=V.closed('5m'),a15=V.closed('15m'),a1h=V.closed('1h'),src=tf==='5m'?a5:a15;
 if(src.length<50){$('wsFilters').textContent='Insufficient closed candles. Reload history first.';return;}
 const bars=Number.isFinite(n)?src.slice(-n):src,tot=Array(17).fill(0),pass=Array(17).fill(0),scores=[];
 const h5=[],h15=[],h1=[];let i5=0,i15=0,i1=0,count=0,gate=0,confl=0;
 for(let bi=0;bi<bars.length;bi++){
  const bar=bars[bi],t=bar.closeTime||bar.time+(tf==='5m'?300000:900000);
  while(i5<a5.length&&(a5[i5].closeTime||a5[i5].time+300000)<=t){h5.push(a5[i5++]);if(h5.length>240)h5.shift();}
  while(i15<a15.length&&(a15[i15].closeTime||a15[i15].time+900000)<=t){h15.push(a15[i15++]);if(h15.length>240)h15.shift();}
  while(i1<a1h.length&&(a1h[i1].closeTime||a1h[i1].time+3600000)<=t){h1.push(a1h[i1++]);if(h1.length>240)h1.shift();}
  if(h5.length<30||h15.length<30||h1.length<30)continue;
  const r=evalBar(h5,h15,h1);count++;scores.push(r.score);r.checks.forEach((x,i)=>{tot[i]++;if(x[2])pass[i]++;});r.hardChecks.forEach((x,i)=>{tot[9+i]++;if(x[1])pass[9+i]++;});
  if(r.score>=8)gate++;if(r.score>=8&&r.allHardGates)confl++;
  if(bi%100===0){$('wsFilters').textContent='Replay processing '+bi.toLocaleString()+' / '+bars.length.toLocaleString()+' bars…';await new Promise(resolve=>setTimeout(resolve,0));}
 }
 const names=['M15 displacement+BOS OB','OB retests','M5 volume','M5 Pin Bar / Marubozu','M15 structure','MTF alignment','M15 directional FVG','Peak session','PDH/PDL rejection','H1 directional agreement','M15 liquidity sweep','Recent M15 BOS / CHoCH','Recent M5 BOS / CHoCH','M5 same-direction FVG / OB','M5 ATR ≥ $45','London / NY session hard gate','M5 pattern direction agrees'];
 const rows=names.map((name,i)=>({name,rate:tot[i]?pass[i]/tot[i]*100:0,p:pass[i],n:tot[i]})).sort((a,b)=>a.rate-b.rate);
 $('wsCount').textContent=count;$('wsGate').textContent=gate+' ('+(count?(gate/count*100).toFixed(1):'0')+'%)';$('wsMean').textContent=scores.length?(scores.reduce((x,y)=>x+y,0)/scores.length).toFixed(2)+'/10':'—';$('wsCandidates').textContent=confl;
 $('wsFilters').innerHTML='<b>Filter pass rates · lowest first</b>'+rows.map(x=>'<div style="padding:5px 0;border-bottom:1px solid #26364d">'+x.name+': '+x.p+'/'+x.n+' passed · '+x.rate.toFixed(1)+'% pass · '+(100-x.rate).toFixed(1)+'% reject</div>').join('')+'<p>Available window: '+new Date(bars[0].time).toISOString()+' to '+new Date(bars.at(-1).time).toISOString()+'. This replay uses only the currently loaded Binance USDⓈ-M Futures closed-candle window (up to 300 bars per timeframe), with causal displacement+BOS OB, confirmed structure, directional FVGs and closed-candle filters. It measures setup frequency and filter rejection, not executed trade P&L or profitability. The 2026 archive is paused; no Spot candles are used.</p>';
};
async function performance(){
 const el=$('wsPerformance');try{
  if(typeof getAllSignals!=='function'){el.textContent='Journal API unavailable.';return;}
  const all=await getAllSignals(),done=all.filter(x=>['WIN','LOSS'].includes(x.outcome)).sort((x,y)=>(x.candleTime||x.createdAt)-(y.candleTime||y.createdAt));
  if(!done.length){el.textContent=all.length+' records · no completed outcomes yet. Diagnostics need manually recorded wins/losses.';return;}
  const rows=done.map(x=>({signal:x,r:Number.isFinite(Number(x.realizedR))?Number(x.realizedR):x.outcome==='WIN'?Math.max(0,Number(x.plannedRR)||0):-1}));
  const wins=rows.filter(x=>x.signal.outcome==='WIN'),losses=rows.filter(x=>x.signal.outcome==='LOSS'),p=wins.length/rows.length,avgWin=wins.length?wins.reduce((s,x)=>s+x.r,0)/wins.length:0;
  let ws=0,mws=0,ls=0,mls=0,eq=0,peak=0,dd=0;
  rows.forEach(x=>{if(x.signal.outcome==='WIN'){ws++;ls=0;}else{ls++;ws=0;}mws=Math.max(mws,ws);mls=Math.max(mls,ls);eq+=x.r;peak=Math.max(peak,eq);dd=Math.max(dd,peak-eq);});
  const net=rows.reduce((s,x)=>s+x.r,0),exp=net/rows.length,winR=wins.reduce((s,x)=>s+x.r,0),lossR=losses.reduce((s,x)=>s+Math.abs(x.r),0),avgLossR=losses.length?lossR/losses.length:1,pf=lossR?winR/lossR:winR?Infinity:null;
  const riskPct=Math.max(.01,Math.min(3,Number($('wsRiskPct').value)||.5))/100,lossStep=riskPct*avgLossR<1?-Math.log(1-riskPct*avgLossR):Infinity,winStep=Math.log(1+riskPct*Math.max(0,avgWin)),boundary=-Math.log(.5);
  let ruin=null;
  if(rows.length>=20&&p===1)ruin=0;
  else if(rows.length>=20&&p===0)ruin=1;
  else if(rows.length>=20&&Number.isFinite(lossStep)&&p*winStep-(1-p)*lossStep>0){
   const f=k=>p*Math.exp(-k*winStep)+(1-p)*Math.exp(k*lossStep)-1;let lo=1e-9,hi=1;
   while(f(hi)<0&&hi<1e6)hi*=2;
   if(hi<1e6){for(let i=0;i<100;i++){const mid=(lo+hi)/2;if(f(mid)>0)hi=mid;else lo=mid;}ruin=Math.exp(-((lo+hi)/2)*boundary);}
  }else if(rows.length>=20)ruin=1;
  const groups={};rows.forEach(x=>{const k=x.signal.setupType||x.signal.strategySetup||'UNCLASSIFIED / LEGACY',g=groups[k]||(groups[k]={n:0,r:0,w:0});g.n++;g.r+=x.r;if(x.signal.outcome==='WIN')g.w++;});
  const ranked=Object.entries(groups).filter(([,g])=>g.n>=3).sort((a,b)=>b[1].r-a[1].r),best=ranked[0];
  const bestText=best?best[0]+' · '+(best[1].r>=0?'+':'')+best[1].r.toFixed(2)+'R · '+best[1].n+' trades':'Not enough tagged setup samples (minimum 3).';
  const ruinText=rows.length<20?'Not estimated · need 20 completed outcomes':ruin===null?'Not estimable from sample':(ruin*100).toFixed(1)+'% modelled chance of 50% equity drawdown';
  el.textContent=all.length+' records · '+rows.length+' completed · '+(p*100).toFixed(1)+'% win rate · expectancy '+(exp>=0?'+':'')+exp.toFixed(2)+'R · PF '+(pf===null?'—':pf===Infinity?'∞':pf.toFixed(2))+' · max winning streak '+mws+' · max losing streak '+mls+' · max drawdown '+dd.toFixed(2)+'R · '+ruinText+' · most profitable setup: '+bestText+'.';
  el.textContent+=' Modelled: WIN uses plannedRR unless realizedR exists; LOSS assumes −1R. Risk-of-ruin assumes independent trades, constant fractional risk and a 50% equity-drawdown boundary; not a forecast.';
 }catch(e){el.textContent='Journal read failed: '+e.message;}
}
$('wsRefresh').onclick=performance;performance();
redraw();
})();