'use strict';
/* Read-only analytics over manually recorded local journal outcomes. */
(function(){
  const $r=id=>document.getElementById(id);
  let busy=false,lastSignals=[];
  function setStatus(message,type){const el=$r('researchStatus');if(el){el.textContent=message;el.className='pill '+(type||'warn');}}
  function n(value,fallback=0){const v=Number(value);return Number.isFinite(v)?v:fallback;}
  function modelledR(signal){return signal.outcome==='WIN'?Math.max(0,n(signal.realizedR,n(signal.plannedRR,0))):signal.outcome==='LOSS'?-Math.max(0,n(signal.realizedR,-1)):0;}
  function estimateDrawdownRisk(completed,riskPct){
    if(completed.length<20)return null;
    const fraction=riskPct/100;if(!(fraction>0&&fraction<0.5))return null;
    const outcomes=completed.map(modelledR);
    const runs=2500,horizon=100,limit=.5;
    let hit=0,seed=2166136261;
    const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
    for(let r=0;r<runs;r++){
      let equity=1,ruined=false;
      for(let t=0;t<horizon;t++){
        const result=outcomes[Math.floor(random()*outcomes.length)];
        equity*=Math.max(0,1+fraction*result);
        if(equity<=limit){ruined=true;break;}
      }
      if(ruined)hit++;
    }
    return hit/runs*100;
  }
  function calculate(signals){
    const wins=signals.filter(s=>s.outcome==='WIN'),losses=signals.filter(s=>s.outcome==='LOSS');
    const pending=signals.filter(s=>!['WIN','LOSS','BREAKEVEN','VOID'].includes(s.outcome||'PENDING'));
    const completed=[...wins,...losses].sort((a,b)=>(a.candleTime||a.createdAt)-(b.candleTime||b.createdAt));
    const rValues=completed.map(modelledR),winR=rValues.filter(x=>x>0),lossR=rValues.filter(x=>x<0);
    const totalR=rValues.reduce((a,b)=>a+b,0),grossWin=winR.reduce((a,b)=>a+b,0),grossLoss=-lossR.reduce((a,b)=>a+b,0);
    let currentWin=0,currentLoss=0,maxWin=0,maxLoss=0;
    for(const s of completed){
      if(s.outcome==='WIN'){currentWin++;currentLoss=0;maxWin=Math.max(maxWin,currentWin);}
      else{currentLoss++;currentWin=0;maxLoss=Math.max(maxLoss,currentLoss);}
    }
    const groups={};
    for(const s of completed){
      const key=s.setupType||s.pattern||'UNCLASSIFIED';
      if(!groups[key])groups[key]={count:0,netR:0};
      groups[key].count++;groups[key].netR+=modelledR(s);
    }
    const best=Object.entries(groups).filter(([,v])=>v.count>=3).sort((a,b)=>b[1].netR-a[1].netR)[0]||null;
    const riskPct=n($r('sizerRisk')?.value,1);
    const ruin=estimateDrawdownRisk(completed,riskPct);
    return {wins,losses,pending,completed,totalR,grossWin,grossLoss,
      expectancy:completed.length?totalR/completed.length:null,
      profitFactor:grossLoss?grossWin/grossLoss:(grossWin>0?Infinity:null),
      avgRR:completed.length?winR.length?grossWin/winR.length:null:null,
      maxWin,maxLoss,best,ruin};
  }
  function render(signals){
    const s=calculate(signals);
    $r('researchTotal').textContent=signals.length;
    $r('researchPending').textContent=s.pending.length;
    $r('researchCompleted').textContent=s.wins.length+' / '+s.losses.length;
    $r('researchWinRate').textContent=s.completed.length?(s.wins.length/s.completed.length*100).toFixed(1)+'%':'—';
    $r('researchAvgRR').textContent=s.avgRR===null?'—':s.avgRR.toFixed(2)+':1';
    $r('researchExpectancy').textContent=s.expectancy===null?'—':(s.expectancy>=0?'+':'')+s.expectancy.toFixed(2)+'R / signal';
    $r('researchPF').textContent=s.profitFactor===null?'—':s.profitFactor===Infinity?'∞':s.profitFactor.toFixed(2);
    $r('researchWinningStreak').textContent=s.maxWin;
    $r('researchLosingStreak').textContent=s.maxLoss;
    $r('researchRiskRuin').textContent=s.ruin===null?'Need 20 outcomes':s.ruin.toFixed(1)+'% / 100 trades';
    $r('researchBestSetup').textContent=s.best?s.best[0]+' · '+(s.best[1].netR>=0?'+':'')+s.best[1].netR.toFixed(2)+'R ('+s.best[1].count+')':'Need 3 tagged trades';
    const select=$r('researchSignalSelect'),previous=select.value;select.textContent='';
    const option=document.createElement('option');option.value='';option.textContent=s.pending.length?'Choose a pending signal…':'No pending signals';select.appendChild(option);
    s.pending.forEach(signal=>{const opt=document.createElement('option');opt.value=signal.id;opt.textContent=(signal.direction||'SIGNAL')+' · '+new Date(signal.createdAt).toLocaleString()+' · entry '+(Number.isFinite(signal.entry)?'$'+Number(signal.entry).toFixed(2):'—');select.appendChild(opt);});
    if(s.pending.some(x=>x.id===previous))select.value=previous;
    const notes=[];
    if(!s.completed.length)notes.push('No completed WIN/LOSS outcomes yet.');
    if(s.completed.length<20)notes.push('Collect at least 20 completed outcomes before interpreting risk estimates.');
    if(s.pending.length)notes.push(s.pending.length+' pending signal(s) excluded.');
    if(s.completed.length)notes.push('Modelled results assume full planned TP for wins and full SL for losses unless realizedR is recorded.');
    notes.push('Risk estimate is a seeded Monte Carlo model of a 50% equity drawdown over 100 trades, using the current risk % and resampled journal outcomes. It is not a guarantee or account liquidation calculation.');
    $r('researchNotes').textContent=notes.join(' ');
    setStatus('JOURNAL ANALYSED','ok');lastSignals=signals;
  }
  async function refresh(){
    if(busy||!window.indexedDB||typeof getAllSignals!=='function')return;
    busy=true;
    try{
      if(typeof journalDB==='undefined'||!journalDB){setStatus('WAITING FOR JOURNAL','warn');return;}
      render(await getAllSignals());
    }catch(error){console.error('Research analytics error:',error);setStatus('ANALYTICS ERROR','bad');$r('researchMessage').textContent='Could not read local journal: '+(error.message||'unknown error');}
    finally{busy=false;}
  }
  async function markOutcome(outcome){
    if(busy)return;const id=$r('researchSignalSelect').value;
    if(!id){$r('researchMessage').textContent='Select a pending signal first.';return;}
    const signal=lastSignals.find(s=>s.id===id);
    if(!signal||['WIN','LOSS','BREAKEVEN','VOID'].includes(signal.outcome)){await refresh();return;}
    busy=true;
    try{
      await updateSignalOutcome(id,outcome,{source:'MANUAL_USER_RECORDED',recordedAt:Date.now(),note:'Manually checked against chart; not broker-verified.'});
      $r('researchMessage').textContent='Recorded '+outcome+' for '+id+'.';await refresh();
    }catch(error){$r('researchMessage').textContent='Outcome update failed: '+(error.message||'unknown error');}
    finally{busy=false;}
  }
  $r('researchMarkWin').addEventListener('click',()=>markOutcome('WIN'));
  $r('researchMarkLoss').addEventListener('click',()=>markOutcome('LOSS'));
  refresh();setInterval(refresh,15000);
})();
