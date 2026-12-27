'use strict';
/* Download and cache the public Futures archive in memory only. No phone storage writes. */
(function(){
  const $=id=>document.getElementById(id);
  const months=['01','02','03','04','05','06','07','08','09','10','11','12'];
  let busy=false,archive=[];
  function status(message,kind='warn'){const e=$('archiveStatus');if(e){e.textContent=message;e.className='pill '+kind;}}
  async function fetchMonth(month){
    const url='./data/futures/btcusdt-5m-2026-'+month+'.csv.gz';
    const response=await fetch(url,{cache:'no-store'});
    if(response.status===404)return [];
    if(!response.ok)throw new Error('Archive '+month+' HTTP '+response.status);
    if(!('DecompressionStream' in window))throw new Error('This Chrome version does not support gzip streaming decompression');
    const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
    const text=await new Response(stream).text();
    const lines=text.trim().split(/\r?\n/);
    if(lines.shift()!=='time,open,high,low,close,volume,closeTime')throw new Error('Invalid CSV header in month '+month);
    const rows=[];
    for(const line of lines){
      const p=line.split(',');
      if(p.length!==7)continue;
      const v=p.map(Number);
      if(v.every(Number.isFinite))rows.push(v);
    }
    return rows;
  }
  async function load(){
    if(busy)return;
    busy=true;archive=[];status('LOADING FUTURES ARCHIVE');
    try{
      let count=0,loaded=0;
      for(const month of months){
        const rows=await fetchMonth(month);
        if(rows.length){archive.push({month,rows});count+=rows.length;loaded++;}
        status('LOADED '+loaded+' MONTHS · '+count.toLocaleString()+' CANDLES');
      }
      if(!count)throw new Error('No Futures archive files found. Run the GitHub Actions archive workflow first.');
      window.IPALM_FUTURES_ARCHIVE={market:'BINANCE_USDS_M_FUTURES',symbol:'BTCUSDT',interval:'5m',months:archive,candleCount:count,loadedAt:Date.now()};
      $('archiveSummary').textContent=count.toLocaleString()+' closed M5 candles across '+loaded+' available month files. Compressed files remain on GitHub; decoded candles are held in memory only.';
      status('ARCHIVE READY','ok');
    }catch(error){
      status('ARCHIVE UNAVAILABLE','bad');
      $('archiveSummary').textContent=error.message;
    }finally{busy=false;}
  }
  function init(){const button=$('loadFuturesArchive');if(button)button.addEventListener('click',load);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
