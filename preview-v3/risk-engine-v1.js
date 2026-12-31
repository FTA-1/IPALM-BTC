'use strict';
/* Pure linear USDT-M Futures risk sizing. No account access or order execution. */
(function(root){
  function roundUpStep(value,step){
    const places=Math.max(0,Math.min(10,(String(step).split('.')[1]||'').length));
    return Number((Math.ceil((value-1e-12)/step)*step).toFixed(places));
  }
  function roundDownStep(value,step){
    const places=Math.max(0,Math.min(10,(String(step).split('.')[1]||'').length));
    return Number((Math.floor((value+1e-12)/step)*step).toFixed(places));
  }
  function size(input){
    const balance=Number(input.balance),riskPct=Number(input.riskPct),entry=Number(input.entry);
    const stop=Number(input.stop),target=Number(input.target),leverage=Number(input.leverage);
    const step=Number(input.step),minQty=Number(input.minQty),minNotional=Number(input.minNotional);
    const values=[balance,riskPct,entry,stop,target,leverage,step,minQty,minNotional];
    if(!values.every(Number.isFinite)||balance<=0||riskPct<=0||riskPct>3||entry<=0||stop<=0||target<=0||leverage<1||leverage>125||step<=0||minQty<=0||minNotional<=0)
      return{valid:false,reason:'Invalid inputs or leverage above Binance BTCUSDT maximum 125×.'};
    const side=stop<entry&&target>entry?'LONG':stop>entry&&target<entry?'SHORT':null;
    if(!side)return{valid:false,reason:'Stop and target must be on opposite sides of entry.'};
    const stopDistance=Math.abs(entry-stop),targetDistance=Math.abs(target-entry),rr=targetDistance/stopDistance;
    if(rr<2)return{valid:false,reason:'Rejected: minimum reward-to-risk is 2:1.',rr,side};
    const riskBudget=balance*riskPct/100,rawQty=riskBudget/stopDistance;
    const qty=roundDownStep(rawQty,step),notional=qty*entry,loss=qty*stopDistance,margin=notional/leverage;
    const minByNotional=roundUpStep(minNotional/entry,step);
    const minValidQty=roundUpStep(Math.max(minQty,minByNotional),step);
    const minLoss=minValidQty*stopDistance,minRiskPct=minLoss/balance*100;
    const valid=qty>=minValidQty-1e-12&&notional>=minNotional-1e-8&&loss<=riskBudget+1e-8;
    return{valid,reason:valid?'Size passes quantity, notional, 2R and risk-budget checks.':'Rejected: exchange minimum exceeds the risk budget. Never round quantity up.',
      side,rr,riskBudget,rawQty,qty,notional,loss,margin,minValidQty,minLoss,minRiskPct,riskPctActual:loss/balance*100,stopDistance,targetDistance};
  }
  root.IPALM_RISK_ENGINE={version:1,size};
})(window);
