async(page)=>{
 const config=/* E2E_CONFIG */{};
 if(!config.cases?.length)throw Error('First run scripts/prepare-all-activities-e2e.cjs');
 const browser=page.context().browser(),results=[],failures=[];let cursor=0;
 const save=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dakarlife-player')));
 const account=p=>p.evaluate(async()=>{const r=await fetch('/api/progression');const d=await r.json();if(!r.ok)throw Error(d.error);return d.account});
 async function run(test){
  const mobile=test.index%2===1,errors=[];
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1200,height:800},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));
  await context.addInitScript(({hood,index})=>{
   if(!location.protocol.startsWith('http'))return;
   const NativeDate=Date;window.__activityClockOffset=0;
   function GameDate(...args){if(!new.target)return new NativeDate(NativeDate.now()+window.__activityClockOffset).toString();return args.length?new NativeDate(...args):new NativeDate(NativeDate.now()+window.__activityClockOffset);}
   Object.setPrototypeOf(GameDate,NativeDate);GameDate.prototype=NativeDate.prototype;GameDate.now=()=>NativeDate.now()+window.__activityClockOffset;window.Date=GameDate;
   if(localStorage.getItem('all-activity-e2e'))return;localStorage.setItem('all-activity-e2e','1');
   const today=new Date().toISOString().slice(0,10),username='Activity QA '+index;
   localStorage.setItem('dakarlife-character-v3',JSON.stringify({username,neighborhood:hood}));
   localStorage.setItem('dakarlife-player',JSON.stringify({username,joined:true,introSeen:true,homeVisited:true,neighborhood:hood,lastRentDate:today,lastLoginDate:today,balance:50000,xp:1000,reputation:500,hunger:100,energy:100,hygiene:100,fun:100,social:100}));
  },{hood:test.hood,index:test.index});
  try{
   const entry=config.mode==='challenge'?'/game?challenge='+test.id:'/game';await p.goto(config.base+entry);
   await p.waitForFunction(()=>!!JSON.parse(localStorage.getItem('dakarlife-player')||'{}').progressionApplied);
   let missionResult=null;
   if(config.mode!=='challenge'){
    await p.getByRole('button',{name:/Sortir dans le quartier/}).click();
    await p.getByRole('button',{name:'Se déplacer en ville',exact:true}).click();
    await p.getByRole('button').filter({hasText:test.placeName}).filter({hasText:test.seller}).click();
    await p.getByRole('button',{name:/À pied/}).click();
    if(test.id.startsWith('beach-')&&['beach-ngor','beach-yoff','beach-sport'].includes(test.id))await p.getByRole('heading',{name:test.placeName,exact:true}).waitFor({timeout:120000});
    else{const owner=p.getByRole('button',{name:'Parler à '+test.seller,exact:true});await owner.waitFor({timeout:120000});await owner.click();}
    const activities=p.getByRole('region',{name:'Activités du quartier',exact:true}),button=activities.getByRole('button');
    await button.scrollIntoViewIfNeeded();if(await button.isDisabled())throw Error('Healthy qualified player denied mission');
    const rewardText=await button.innerText(),quote=rewardText.match(/\+([\d\s\u202f\u00a0]+) VCFA\s*·\s*\+(\d+) XP\s*·\s*\+(\d+) statut\s*·\s*(\d+) s/);
    if(!quote)throw Error('Cannot read mission quote: '+rewardText);
    const before=await save(p),terms={money:Number(quote[1].replace(/\s/g,'')),xp:Number(quote[2]),status:Number(quote[3]),seconds:Number(quote[4])};
    await button.click();await p.waitForTimeout(600);
    // Timed legacy missions use a controlled browser wall clock. Mini-games below use real time.
    await p.evaluate(seconds=>{window.__activityClockOffset+=(seconds+2)*1000},terms.seconds);
    await p.waitForFunction(id=>!!JSON.parse(localStorage.getItem('dakarlife-player')).cityActivityHistory?.[id+':mission'],test.id,{timeout:12000});
    const after=await save(p);
    if(after.balance-before.balance!==terms.money||after.xp-before.xp!==terms.xp||after.reputation-before.reputation!==terms.status)throw Error('Timed mission settled a different quote');
    await p.waitForTimeout(650);const stable=await save(p);if(stable.balance!==after.balance||stable.xp!==after.xp)throw Error('Timed mission paid twice');
    if(!(await button.isDisabled()))throw Error('Timed mission cooldown not enforced');
    missionResult={...terms,clock:'controlled browser wall clock',cooldown:true,receipt:after.cityActivityHistory[test.id+':mission']};
    await p.screenshot({path:`output/playwright/activity-${test.id}-mission.png`});
    if(config.mode==='both')await p.getByRole('region',{name:'Parler avec '+test.seller,exact:true}).getByRole('button',{name:/Travailler : jouer le défi/}).click();
   }
   let scored=null;
   if(config.mode!=='mission'){
    const dialog=p.getByRole('dialog',{name:test.title,exact:true});await dialog.waitFor();
    await dialog.getByRole('button',{name:new RegExp(['Découverte','Confirmé','Expert'][test.difficulty-1])}).click();
    const preview=await dialog.getByTestId('activity-reward-preview').innerText();
    if(!preview.includes(test.band.label)||!preview.includes(String(test.band.credits*test.difficulty)+' éclats'))throw Error('Wrong reward-band preview');
    const started=p.waitForResponse(r=>r.url().endsWith('/api/progression')&&r.request().method()==='POST'&&r.request().postDataJSON().action==='start');
    const prior=await account(p);await dialog.getByRole('button',{name:'Jouer le défi',exact:true}).click();
    const startResponse=await started,startData=await startResponse.json();if(!startResponse.ok())throw Error(startData.error);
    const run=startData.account.run;
    await dialog.getByLabel('Aire de jeu').waitFor();
    // Exercise the same pointer/keyboard handlers the player uses; never POST a fabricated score.
    const uiInput=await dialog.evaluate(async(root,{run,kind,mobile})=>{
     const duration=run.difficulty===1?18000:run.difficulty===2?22000:26000,count=run.difficulty===1?8:run.difficulty===2?12:16;
     let seed=run.seed>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
     const prompts=Array.from({length:count},(_,i)=>{const lane=Math.floor(random()*4);random();return{at:2600+i*(duration-4000)/(count-1),lane}});
     const elapsed=parseFloat(root.querySelector('div.h-1 > div').style.width)*duration/100,epoch=performance.now()-elapsed;
     return await Promise.all(prompts.map(prompt=>new Promise(resolve=>setTimeout(()=>{
      const lane=kind==='timing'?0:prompt.lane;
      if(mobile){root.querySelectorAll('button.touch-manipulation')[lane].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch',pointerId:1,isPrimary:true}));}
      else window.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:String(lane+1),code:kind==='timing'?'Space':'Digit'+(lane+1)}));
      resolve({lane,at:Math.round(performance.now()-epoch)});
     },Math.max(0,prompt.at-(performance.now()-epoch))))));
    },{run,kind:test.kind,mobile});
    await dialog.getByRole('button',{name:'Retour au quartier',exact:true}).waitFor({timeout:18000});
    const after=await account(p),result=after.lastResult;
    if(result.runId!==run.id||result.challengeId!==test.id||result.difficulty!==test.difficulty||result.score<500)throw Error('Challenge result mismatch: '+JSON.stringify(result));
    const quality=result.score/1000,credits=Math.floor(test.band.credits*(.25+.75*quality)*test.difficulty)+(test.difficulty===3&&result.score>=900?20:0),mastery=Math.round(test.band.mastery*quality*test.difficulty);
    const thriving=Object.values(run.needs).every(n=>n>=70),severity=n=>n<10?.4:n<20?.25:n<40?.1:0;
    const pay=thriving?1.1:Math.max(.5,(1-severity(run.needs.hunger))*(1-severity(run.needs.hygiene)*.5));
    const expectedMoney=Math.round(Math.round(test.rewards.money*(.25+.75*quality)*test.difficulty)*pay);
    if(result.credits!==credits||result.mastery!==mastery||result.money!==expectedMoney)throw Error('Wrong activity-specific reward: '+JSON.stringify(result));
    if(after.credits-prior.credits!==result.credits||after.totals.money-prior.totals.money!==result.money||after.totals.xp-prior.totals.xp!==result.xp||after.totals.status-prior.totals.status!==result.status)throw Error('Server wallet delta mismatch');
    await p.waitForFunction(t=>{const state=JSON.parse(localStorage.getItem('dakarlife-player'));return state.progressionApplied?.totals.money===t.money&&state.progressionApplied?.totals.xp===t.xp},after.totals);
    const replay=await p.evaluate(async runId=>{const r=await fetch('/api/progression',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'finish',runId,inputs:[]})});return(await r.json()).account},run.id);
    if(replay.credits!==after.credits||replay.totals.money!==after.totals.money)throw Error('Repeated completion paid twice');
    const board=await p.evaluate(async({id,difficulty})=>(await(await fetch('/api/progression?board=1&challenge='+id+'&difficulty='+difficulty)).json()).rows,{id:test.id,difficulty:test.difficulty});
    if(!board.some(row=>row.mine&&row.score===result.score))throw Error('Score absent from leaderboard');
    if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Horizontal overflow');
    await p.screenshot({path:`output/playwright/activity-${test.id}-result.png`});
    scored={...result,inputs:uiInput.length,rewardBand:test.rewardBand,replaySafe:true,leaderboard:true,realTime:true};
   }
   if(errors.length)throw Error(errors.join('; '));
   const record={id:test.id,title:test.title,mobile,kind:test.kind,mission:missionResult,challenge:scored,pageErrors:errors};
   results.push(record);console.log('PASS '+test.id+' '+(scored?scored.score:'mission'));
  }catch(error){await p.screenshot({path:`output/playwright/activity-${test.id}-failure.png`}).catch(()=>{});failures.push({id:test.id,message:error.message,pageErrors:errors});console.log('FAIL '+test.id+': '+error.message);}
  finally{await context.close();}
 }
 await Promise.all(Array.from({length:config.workers},async()=>{while(cursor<config.cases.length){const test=config.cases[cursor++];await run(test);}}));
 // Let the CLI persist the complete JSON output even if some cases failed.
 return {mode:config.mode,offset:config.offset,total:config.cases.length,passed:results.length,failed:failures.length,results,failures};
}
