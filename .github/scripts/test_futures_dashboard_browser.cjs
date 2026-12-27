const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  class MockWebSocket{
   constructor(url){this.url=url;window.__ipalMws=url;this.readyState=0;setTimeout(()=>{this.readyState=1;this.onopen?.();this.emit();},35);}
   emit(){
    const now=Date.now(),price='49271.50';
    const events=[
     {e:'24hrTicker',c:price,P:'0.50',h:'50000',l:'48000',v:'1234'},
     ...['5m','15m','1h'].map(tf=>({e:'kline',k:{i:tf,t:now-(tf==='5m'?300000:tf==='15m'?900000:3600000),T:now,o:'49200',h:'49300',l:'49100',c:price,v:'1',x:false}}))
    ];
    events.forEach(data=>this.onmessage?.({data:JSON.stringify({stream:'mock',data})}));
   }
   send(){} close(){this.readyState=3;this.onclose?.();}
  }
  MockWebSocket.CONNECTING=0;MockWebSocket.OPEN=1;MockWebSocket.CLOSING=2;MockWebSocket.CLOSED=3;
  window.WebSocket=MockWebSocket;
 });
 await page.route('https://fapi.binance.com/**',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname.endsWith('/exchangeInfo')){
   return route.fulfill({contentType:'application/json',body:JSON.stringify({symbols:[{symbol:'BTCUSDT',contractType:'PERPETUAL',status:'TRADING',filters:[
    {filterType:'PRICE_FILTER',tickSize:'0.10',minPrice:'0.10'},
    {filterType:'LOT_SIZE',stepSize:'0.001',minQty:'0.001'},
    {filterType:'MARKET_LOT_SIZE',stepSize:'0.001',minQty:'0.001'},
    {filterType:'MIN_NOTIONAL',notional:'50'}
   ]}]})});
  }
  if(url.pathname.endsWith('/klines')){
   const tf=url.searchParams.get('interval')||'5m',ms=tf==='1d'?86400000:tf==='1h'?3600000:tf==='15m'?900000:300000;
   const count=Number(url.searchParams.get('limit')||300),now=Math.floor(Date.now()/ms)*ms;
   const rows=Array.from({length:count},(_,i)=>{
    const time=now-(count-i)*ms,base=49200+Math.sin(i/7)*120+i*.15;
    const open=base,close=base+Math.sin(i/3)*20,high=Math.max(open,close)+45,low=Math.min(open,close)-45;
    return [time,String(open),String(high),String(low),String(close),'1',time+ms-1,'49200','100','0.5','0','0'];
   });
   return route.fulfill({contentType:'application/json',body:JSON.stringify(rows)});
  }
  return route.fulfill({status:404,body:'{}'});
 });
 await page.goto('http://127.0.0.1:4173/preview-v3/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__ipalMws&&window.__ipalMws.includes('/market/stream'),null,{timeout:10000});
 assert(await page.locator('#chartZoomIn').isVisible());
 assert(await page.locator('#chartZoomOut').isVisible());
 assert(await page.locator('#chartReset').isVisible());
 assert(await page.locator('#chartLive').isVisible());
 await page.locator('#chartZoomIn').click();
 assert((await page.locator('#candleState').innerText()).includes('Following live'));
 const chart=page.locator('#chart'),chartBox=await chart.boundingBox();
 await page.mouse.move(chartBox.x+chartBox.width*.70,chartBox.y+chartBox.height*.55);
 await page.mouse.down();await page.mouse.move(chartBox.x+chartBox.width*.48,chartBox.y+chartBox.height*.55,{steps:5});await page.mouse.up();
 assert((await page.locator('#candleState').innerText()).includes('Manual chart view'));
 await page.locator('#chartLive').click();
 assert((await page.locator('#candleState').innerText()).includes('Following live'));
 await page.locator('#chartReset').click();

 assert((await page.evaluate(()=>window.__ipalMws)).includes('fstream.binance.com/market/stream'));
 await page.locator('#wsRiskMsg').waitFor({state:'visible',timeout:20000});
 await page.waitForFunction(()=>document.getElementById('wsRiskMsg')?.textContent.includes('Live Futures filters'),null,{timeout:20000});
 assert((await page.locator('body').innerText()).includes('BINANCE USDⓈ-M FUTURES BTCUSDT PERPETUAL'));
 assert.equal(await page.locator('#wsBalance').inputValue(),'31');
 assert.equal(await page.locator('#wsRiskPct').inputValue(),'3');
 assert.equal(await page.locator('#wsLeverage').inputValue(),'20');
 await page.locator('#wsUseLivePrice').click();
 await page.locator('#wsStop').fill('49071.5');
 await page.locator('#wsTarget').fill('49671.5');
 await page.locator('#wsCalc').click();
 assert.equal(await page.locator('#wsLots').innerText(),'0.004 BTC');
 assert((await page.locator('#wsRiskMsg').innerText()).includes('VALID SIZE'));
 await page.locator('#wsRiskPct').fill('1');
 await page.locator('#wsCalc').click();
 assert.equal(await page.locator('#wsLots').innerText(),'NO VALID SIZE');
 assert((await page.locator('#wsMinRisk').innerText()).includes('1.29%'));
 await page.locator('#wsRiskPct').fill('3');
 await page.locator('#wsStop').fill('49471.5');
 await page.locator('#wsTarget').fill('48871.5');
 await page.locator('#wsCalc').click();
 assert.equal(await page.locator('#wsLots').innerText(),'0.004 BTC');
 assert((await page.locator('#wsRiskMsg').innerText()).includes('SHORT'));
 assert.equal(errors.length,0,'Browser page errors: '+errors.join(' | '));
 console.log('Browser smoke passed: Futures feed, mobile chart controls/drag/live-follow, live filters, $31/3%/20x sizing, minimum-risk rejection, LONG and SHORT.');
 await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});
