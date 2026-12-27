/* GitHub-hosted 2026 BTCUSDT M5 archive loader for IPALM replay. */
(function(){
'use strict';
const replay=document.getElementById('wsReplay');
if(!replay)return;
const button=document.createElement('button');
button.type='button';button.id='wsLoad2026Archive';button.textContent='Load GitHub 2026 archive';
replay.parentElement.insertBefore(button,replay);
const status=document.createElement('div');
status.id='wsArchiveStatus';status.className='wm';status.style.marginTop='7px';
status.textContent='2026 archive is stored on GitHub; load it into temporary browser memory for replay.';
replay.parentElement.parentElement.insertBefore(status,replay.parentElement.nextSibling);
function aggregate15(bars){
 const map=new Map();
 for(const b of bars){const k=Math.floor(b.time/900000)*900000;if(!map.has(k))map.set(k,[]);map.get(k).push(b);}
 const out=[];
 for(const [time,a] of map){a.sort((x,y)=>x.time-y.time);if(a.length!==3||a[1].time-a[0].time!==300000||a[2].time-a[1].time!==300000)continue;
 out.push({time,open:a[0].open,high:Math.max(a[0].high,a[1].high,a[2].high),low:Math.min(a[0].low,a[1].low,a[2].low),close:a[2].close,volume:a[0].volume+a[1].volume+a[2].volume,closeTime:a[2].closeTime,closed:true});
 }
 return out.sort((a,b)=>a.time-b.time);
}
function aggregate1h(bars){
 const map=new Map();
 for(const b of bars){const k=Math.floor(b.time/3600000)*3600000;if(!map.has(k))map.set(k,[]);map.get(k).push(b);}
 const out=[];
 for(const [time,a] of map){a.sort((x,y)=>x.time-y.time);if(a.length!==12)continue;let complete=true;for(let i=1;i<12;i++)if(a[i].time-a[i-1].time!==300000)complete=false;if(!complete)continue;
 out.push({time,open:a[0].open,high:Math.max(...a.map(x=>x.high)),low:Math.min(...a.map(x=>x.low)),close:a[11].close,volume:a.reduce((s,x)=>s+x.volume,0),closeTime:a[11].closeTime,closed:true});
 }
 return out.sort((a,b)=>a.time-b.time);
}
async function load(){
 button.disabled=true;status.textContent='Downloading compressed monthly BTCUSDT M5 archives…';
 try{
  if(typeof DecompressionStream!=='function')throw new Error('Gzip decompression is not supported in this browser.');
  const all=[];const now=new Date();
  for(let m=1;m<=now.getUTCMonth()+1;m++){
   const month=String(m).padStart(2,'0');
   const url='./data/btcusdt-5m-2026-'+month+'.csv.gz';
   const response=await fetch(url,{cache:'no-store'});
   if(!response.ok)throw new Error('Month '+month+' archive unavailable (HTTP '+response.status+'). Wait for the GitHub archive job.');
   const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
   const csv=await new Response(stream).text();
   const lines=csv.trim().split(/\r?\n/);
   for(let i=1;i<lines.length;i++){
    const p=lines[i].split(',');if(p.length<7)continue;
    const b={time:Number(p[0]),open:Number(p[1]),high:Number(p[2]),low:Number(p[3]),close:Number(p[4]),volume:Number(p[5]),closeTime:Number(p[6]),closed:true};
    if([b.time,b.open,b.high,b.low,b.close,b.volume,b.closeTime].every(Number.isFinite))all.push(b);
   }
   status.textContent='Downloaded '+month+' · '+all.length.toLocaleString()+' candles';
  }
  all.sort((a,b)=>a.time-b.time);
  if(all.length<10000)throw new Error('Archive is incomplete: only '+all.length+' candles loaded.');
  const m15=aggregate15(all),h1=aggregate1h(all);
  window.IPALM_ARCHIVE={m5:all,m15:m15,h1:h1,loadedAt:Date.now(),source:'GitHub Pages 2026 monthly gzip'};
  status.textContent='ARCHIVE READY · '+all.length.toLocaleString()+' M5 / '+m15.length.toLocaleString()+' M15 / '+h1.length.toLocaleString()+' H1 bars. Source: GitHub. Data held in RAM only; phone storage is not used.';
  const select=document.getElementById('wsReplayBars');
  if(select){const option=[...select.options].find(x=>x.value==='all');if(option)select.value='all';}
 }catch(error){window.IPALM_ARCHIVE=null;status.textContent='ARCHIVE LOAD FAILED · '+error.message;}
 finally{button.disabled=false;}
}
button.addEventListener('click',load);
})();