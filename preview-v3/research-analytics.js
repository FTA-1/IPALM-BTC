'use strict';

/* =========================================================
   IPALM-BTC RESEARCH & ANALYTICS v1
   Read-only analysis of the local IndexedDB signal journal.
   Manual outcomes only. Never changes live strategy rules.
   ========================================================= */

(function(){
  const $r=id=>document.getElementById(id);
  let busy=false;
  let lastSignals=[];

  function setStatus(message,type){
    const el=$r('researchStatus');
    if(!el)return;
    el.textContent=message;
    el.className='pill '+(type||'warn');
  }

  function number(value){
    return Number.isFinite(Number(value))?Number(value):0;
  }

  function calculate(signals){
    const wins=signals.filter(s=>s.outcome==='WIN');
    const losses=signals.filter(s=>s.outcome==='LOSS');
    const pending=signals.filter(s=>!['WIN','LOSS','BREAKEVEN','VOID'].includes(s.outcome||'PENDING'));
    const completed=[...wins,...losses].sort((a,b)=>(a.candleTime||a.createdAt)-(b.candleTime||b.createdAt));
    const rrValues=completed.map(s=>number(s.plannedRR)).filter(n=>n>0);
    const averageRR=rrValues.length?rrValues.reduce((a,b)=>a+b,0)/rrValues.length:null;
    const modelledWins=wins.reduce((sum,s)=>sum+number(s.plannedRR),0);
    const modelledLosses=losses.length;
    const totalR=modelledWins-modelledLosses;
    const expectancy=completed.length?totalR/completed.length:null;
    const profitFactor=modelledLosses?modelledWins/modelledLosses:(modelledWins>0?Infinity:null);
    let streak=0,maxStreak=0;
    for(const signal of completed){
      if(signal.outcome==='LOSS'){streak++;maxStreak=Math.max(maxStreak,streak);}
      else streak=0;
    }
    return {wins,losses,pending,completed,averageRR,expectancy,profitFactor,maxStreak};
  }

  function render(signals){
    const stats=calculate(signals);
    $r('researchTotal').textContent=signals.length;
    $r('researchPending').textContent=stats.pending.length;
    $r('researchCompleted').textContent=stats.wins.length+' / '+stats.losses.length;
    $r('researchWinRate').textContent=stats.completed.length
      ?(stats.wins.length/stats.completed.length*100).toFixed(1)+'%'
      :'—';
    $r('researchAvgRR').textContent=stats.averageRR===null?'—':stats.averageRR.toFixed(2)+':1';
    $r('researchExpectancy').textContent=stats.expectancy===null?'—':(stats.expectancy>=0?'+':'')+stats.expectancy.toFixed(2)+'R / signal';
    $r('researchPF').textContent=stats.profitFactor===null?'—':stats.profitFactor===Infinity?'∞':stats.profitFactor.toFixed(2);
    $r('researchLosingStreak').textContent=stats.maxStreak;

    const select=$r('researchSignalSelect');
    const previous=select.value;
    select.textContent='';
    const placeholder=document.createElement('option');
    placeholder.value='';
    placeholder.textContent=stats.pending.length?'Choose a pending signal…':'No pending signals';
    select.appendChild(placeholder);
    stats.pending.forEach(signal=>{
      const option=document.createElement('option');
      option.value=signal.id;
      option.textContent=(signal.direction||'SIGNAL')+' · '+new Date(signal.createdAt).toLocaleString()+
        ' · entry '+(Number.isFinite(signal.entry)?'$'+Number(signal.entry).toFixed(2):'—');
      select.appendChild(option);
    });
    if(stats.pending.some(s=>s.id===previous))select.value=previous;

    const notes=[];
    if(!stats.completed.length)notes.push('No completed WIN/LOSS outcomes yet. Performance statistics are intentionally blank.');
    if(stats.completed.length<20)notes.push('Small sample: collect at least 20 completed signals before drawing conclusions.');
    if(stats.pending.length)notes.push(stats.pending.length+' signal(s) are still pending and excluded from performance calculations.');
    if(stats.completed.length)notes.push('Modelled R assumes full planned TP for every WIN and full planned SL for every LOSS.');
    $r('researchNotes').textContent=notes.join(' ');
    setStatus('JOURNAL ANALYSED','ok');
    lastSignals=signals;
  }

  async function refresh(){
    if(busy||!window.indexedDB||typeof getAllSignals!=='function')return;
    busy=true;
    try{
      if(typeof journalDB==='undefined'||!journalDB){
        setStatus('WAITING FOR JOURNAL','warn');
        return;
      }
      const signals=await getAllSignals();
      render(signals);
    }catch(error){
      console.error('Research analytics error:',error);
      setStatus('ANALYTICS ERROR','bad');
      $r('researchMessage').textContent='Could not read the local journal: '+(error.message||'unknown error');
    }finally{
      busy=false;
    }
  }

  async function markOutcome(outcome){
    if(busy)return;
    const id=$r('researchSignalSelect').value;
    if(!id){
      $r('researchMessage').textContent='Select a pending signal first.';
      return;
    }
    const signal=lastSignals.find(s=>s.id===id);
    if(!signal||['WIN','LOSS','BREAKEVEN','VOID'].includes(signal.outcome)){
      $r('researchMessage').textContent='That signal is no longer pending. Refreshing journal…';
      await refresh();
      return;
    }
    busy=true;
    try{
      await updateSignalOutcome(id,outcome,{
        source:'MANUAL_USER_RECORDED',
        recordedAt:Date.now(),
        note:'Outcome manually recorded after checking the market chart. Not broker-verified.'
      });
      $r('researchMessage').textContent='Recorded '+outcome+' for '+id+'.';
      await refresh();
    }catch(error){
      console.error('Outcome update failed:',error);
      $r('researchMessage').textContent='Outcome update failed: '+(error.message||'unknown error');
    }finally{
      busy=false;
    }
  }

  $r('researchMarkWin').addEventListener('click',()=>markOutcome('WIN'));
  $r('researchMarkLoss').addEventListener('click',()=>markOutcome('LOSS'));

  refresh();
  setInterval(refresh,5000);
})();
