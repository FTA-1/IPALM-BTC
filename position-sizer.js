'use strict';
/* IPALM Futures position sizing. Public exchange metadata only; no order execution. */
(function(){
  const $=id=>document.getElementById(id);
  const API='https://fapi.binance.com/fapi/v1';
  const defaults={balance:31,riskPct:1,leverage:125,stop:200,target:400};
  let filters=null,price=null,lastSignalKey='',busy=false;

  const num=id=>Number($(id)?.value);
  const fmt=(n,d=4)=>Number.isFinite(n)?n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
  const set=(id,value)=>{const el=$(id);if(el)el.textContent=value;};
  const roundUp=(n,step)=>Math.ceil((n-1e-12)/step)*step;
  const roundDown=(n,step)=>Math.floor((n+1e-12)/step)*step;

  async function loadFilters(){
    try{
      const response=await fetch(API+'/exchangeInfo',{cache:'no-store'});
      if(!response.ok)throw new Error('Binance exchangeInfo HTTP '+response.status);
      const data=await response.json();
      const symbol=data.symbols?.find(s=>s.symbol==='BTCUSDT'&&s.status==='TRADING');
      if(!symbol)throw new Error('BTCUSDT perpetual is not trading');
      const get=t=>symbol.filters?.find(f=>f.filterType===t);
      const priceFilter=get('PRICE_FILTER'),lot=get('LOT_SIZE'),marketLot=get('MARKET_LOT_SIZE'),notional=get('MIN_NOTIONAL');
      if(!priceFilter||!lot||!notional)throw new Error('Required BTCUSDT filters missing');
      filters={
        tickSize:Number(priceFilter.tickSize),
        minQty:Math.max(Number(lot.minQty),Number(marketLot?.minQty||0)),
        stepSize:Math.max(Number(lot.stepSize),Number(marketLot?.stepSize||0)),
        minNotional:Number(notional.notional||notional.minNotional||0)
      };
      set('sizerExchange','LIVE · BINANCE USDⓈ-M');
      set('sizerFilters','Step '+filters.stepSize+' BTC · min notional '+fmt(filters.minNotional,2)+' USDT · tick '+fmt(filters.tickSize,2));
      calculate();
    }catch(error){
      set('sizerExchange','FILTERS UNAVAILABLE · BLOCKED');
      set('sizerMessage','Cannot verify current Binance contract filters. Sizing is disabled: '+error.message);
      set('sizerMessage').className='bad';
    }
  }

  function calculate(){
    if(!filters)return;
    const balance=num('sizerBalance'),riskPct=num('sizerRisk'),leverage=num('sizerLeverage');
    const stop=num('sizerStop'),target=num('sizerTarget');
    const signal=window.IPALM_LIVE_SIGNAL||null;
    const livePrice=Number(window.IPALM_V3?.price?.());
    price=Number.isFinite(livePrice)&&livePrice>0?livePrice:price;
    const entry=price;
    set('sizerEntry',entry?'$'+fmt(entry,2):'Waiting for live Futures price');
    const valid=[balance,riskPct,leverage,stop,target].every(Number.isFinite)&&balance>0&&riskPct>0&&riskPct<=3&&leverage>=1&&leverage<=125&&stop>0&&target>0;
    if(!valid){set('sizerMessage','Enter valid values. Risk is capped at 3%; BTCUSDT leverage cannot exceed 125×.');$('sizerMessage').className='bad';return;}
    if(!entry){set('sizerMessage','Waiting for a fresh Binance Futures price.');$('sizerMessage').className='warn';return;}
    const riskBudget=balance*riskPct/100;
    const rawQty=riskBudget/stop;
    const minByNotional=roundUp(filters.minNotional/entry,filters.stepSize);
    const minQty=roundUp(Math.max(filters.minQty,minByNotional),filters.stepSize);
    const desiredQty=roundDown(rawQty,filters.stepSize);
    const qty=desiredQty;
    const rr=target/stop;
    const minLoss=minQty*stop;
    const minRiskPct=minLoss/balance*100;
    const notional=qty*entry;
    const margin=notional/leverage;
    const actualRisk=qty*stop;
    const validQty=qty>=minQty-1e-10&&notional>=filters.minNotional-1e-8;
    set('sizerRiskCash',fmt(riskBudget,3)+' USDT');
    set('sizerMinQty',fmt(minQty,3)+' BTC');
    set('sizerMinRisk',fmt(minLoss,3)+' USDT ('+fmt(minRiskPct,2)+'%)');
    set('sizerRR',fmt(rr,2)+':1');
    set('sizerNotional',validQty?fmt(notional,2)+' USDT':'—');
    set('sizerMargin',validQty?fmt(margin,3)+' USDT (estimate)':'—');
    set('sizerQty',validQty?fmt(qty,3)+' BTC':'NO VALID SIZE');
    const warnings=[];
    if(riskPct>2)warnings.push('Risk above 2% is aggressive for a $31 wallet.');
    if(!validQty)warnings.push('NO TRADE: the smallest exchange-valid quantity would risk '+fmt(minLoss,3)+' USDT ('+fmt(minRiskPct,2)+'%), above your '+fmt(riskPct,2)+'% risk cap. Reduce stop distance or increase the risk cap only if your plan permits.');
    if(rr<2)warnings.push('NO TRADE: target distance is below the required 2:1 reward-to-risk.');
    if(leverage>125)warnings.push('Requested leverage is above Binance BTCUSDT maximum 125×.');
    if(validQty&&rr>=2){
      set('sizerMessage','SIZE PASSES basic quantity, notional and risk checks. Estimated stop loss: '+fmt(actualRisk,3)+' USDT before fees, slippage and funding. Verify available margin, isolated/cross mode and current leverage in Binance before any manual order.');
      $('sizerMessage').className='ok';
    }else{
      set('sizerMessage',warnings.join(' '));
      $('sizerMessage').className='bad';
    }
    set('sizerEntrySide',$('sizerSide').value+' · entry $'+fmt(entry,2));
    set('sizerStopPrice',$('sizerSide').value==='LONG'?'$'+fmt(entry-stop,2):'$'+fmt(entry+stop,2));
    set('sizerTargetPrice',$('sizerSide').value==='LONG'?'$'+fmt(entry+target,2):'$'+fmt(entry-target,2));
  }

  function applySignal(){
    const signal=window.IPALM_LIVE_SIGNAL;
    if(!signal||!signal.entry||!signal.stopLoss||!signal.takeProfit)return;
    const key=[signal.direction,signal.entry,signal.stopLoss,signal.takeProfit].join('|');
    if(key===lastSignalKey)return;
    lastSignalKey=key;
    $('sizerSide').value=signal.direction==='BUY'?'LONG':'SHORT';
    $('sizerStop').value=Math.abs(signal.entry-signal.stopLoss).toFixed(2);
    $('sizerTarget').value=Math.abs(signal.takeProfit-signal.entry).toFixed(2);
    calculate();
  }

  function init(){
    if(!$('sizerBalance'))return;
    Object.entries(defaults).forEach(([key,value])=>{
      const id={balance:'sizerBalance',riskPct:'sizerRisk',leverage:'sizerLeverage',stop:'sizerStop',target:'sizerTarget'}[key];
      $(id).value=value;
      $(id).addEventListener('input',calculate);
      $(id).addEventListener('change',calculate);
    });
    $('sizerSide').addEventListener('change',calculate);
    loadFilters();
    setInterval(()=>{applySignal();calculate();},2000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.IPALM_POSITION_SIZER={refresh:loadFilters,calculate};
})();
