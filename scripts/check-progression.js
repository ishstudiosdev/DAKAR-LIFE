async(page)=>{
 const browser=page.context().browser(),base='http://localhost:3002',results=[],errors=[];
 for(const context of browser.contexts())if(context!==page.context())await context.close();
 const create=async(fixture=false,mobile=false)=>{
  const c=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:mobile?3:2,isMobile:mobile,hasTouch:mobile});
  if(fixture)await c.addCookies([{name:'dakarlife-progression',value:'00000000-0000-0000-0000-000000000099',url:base,httpOnly:true,sameSite:'Strict'}]);
  await c.addInitScript(()=>{
   if(!localStorage.getItem('progression-qa')){
    const today=new Date().toISOString().slice(0,10);localStorage.setItem('progression-qa','1');
    localStorage.setItem('dakarlife-character-v3',JSON.stringify({username:'Progression QA',neighborhood:'centre-ville'}));
    localStorage.setItem('dakarlife-player',JSON.stringify({username:'Progression QA',joined:true,introSeen:true,homeVisited:true,neighborhood:'centre-ville',lastRentDate:today,lastLoginDate:today,balance:50000,xp:1000,reputation:500,hunger:90,energy:90,hygiene:90,fun:90,social:90}));
   }
   for(const kind of ['WebGLRenderingContext','WebGL2RenderingContext']){
    const proto=window[kind]?.prototype;if(!proto)continue;const clear=proto.clear;
    proto.clear=function(...args){window.__qaFrames=(window.__qaFrames||0)+1;return clear.apply(this,args)};
   }
  });
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return {c,p};
 };
 const api=(p,command)=>p.evaluate(async command=>{const r=await fetch('/api/progression',{method:command?'POST':'GET',headers:command?{'Content-Type':'application/json'}:{},body:command?JSON.stringify(command):undefined});return {status:r.status,...await r.json()}},command);
 const save=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('dakarlife-player')));
 const {c,p}=await create();await p.goto(base+'/game?challenge=dance-school');
 await p.getByRole('heading',{name:'Défi sabar',exact:true}).waitFor();
 const before=await api(p);if(before.account.credits!==0)throw Error('Fresh account was credited');
 await p.getByRole('button',{name:/Expert/}).click();
 const started=p.waitForResponse(r=>r.url().endsWith('/api/progression')&&r.request().method()==='POST'&&r.request().postDataJSON().action==='start');
 await p.getByRole('button',{name:'Jouer le défi',exact:true}).click();
 const start=(await (await started).json()).account.run;
 await p.getByText(/Manche 3/).waitFor();
 await p.evaluate(async run=>{
  let value=run.seed>>>0;const random=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296};
  const prompts=Array.from({length:16},(_,i)=>{const lane=Math.floor(random()*4);random();return{at:2600+i*22000/15,lane}});
  const elapsed=parseFloat(document.querySelector('[aria-label="Défi sabar"] div.h-1 > div').style.width)*260;
  await Promise.all(prompts.map(prompt=>new Promise(resolve=>setTimeout(()=>{window.dispatchEvent(new KeyboardEvent('keydown',{key:String(prompt.lane+1),bubbles:true}));resolve()},Math.max(0,prompt.at-elapsed)))));
 },start);
 await p.getByRole('button',{name:'Retour au quartier',exact:true}).waitFor({timeout:15000});
 const earned=await api(p);if(earned.account.lastResult.score<700||earned.account.credits<8||earned.account.mastery<10)throw Error('Scored input reward failed '+JSON.stringify(earned.account.lastResult));
 const balance=earned.account.credits,finish=await api(p,{action:'finish',runId:start.id,inputs:[]});if(finish.account.credits!==balance)throw Error('Repeat finish paid twice');
 await p.screenshot({path:'output/playwright/progression-earned-result.png'});
 await p.getByRole('button',{name:'Retour au quartier',exact:true}).click();
 await p.getByRole('button',{name:/La belle vie/}).click();
 const hub=p.getByRole('dialog',{name:'La belle vie à Dakar'});await hub.waitFor();
 await p.waitForTimeout(200);const paused=await p.evaluate(()=>window.__qaFrames);await p.waitForTimeout(600);if(await p.evaluate(()=>window.__qaFrames)!==paused)throw Error('City kept rendering behind collection');
 await hub.getByRole('button',{name:'Voitures',exact:true}).click();
 const buy=hub.getByRole('button',{name:/^Obtenir/});if(await buy.isDisabled())throw Error('First car not earnable from scored gameplay');await buy.click();
 await hub.getByRole('button',{name:'Équipé',exact:true}).waitFor();
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('dakarlife-player')).activeVehicle?.startsWith('car-'));
 await hub.getByRole('button',{name:/Classement/,exact:true}).click();
 await hub.getByText('Progression QA · toi',{exact:true}).waitFor();
 await p.screenshot({path:'output/playwright/progression-leaderboard.png'});
 await p.keyboard.press('Escape');
 const noMoney=await api(p,{action:'buy',itemId:'mansion-almadies',method:'credits'});if(noMoney.status!==400)throw Error('Insufficient credits accepted');
 await p.waitForTimeout(8100);
 const foul=await api(p,{action:'start',challengeId:'cafe',difficulty:1,needs:{hygiene:0}});if(foul.status!==400||!/hygiène/.test(foul.error))throw Error('NPC hygiene denial missing '+JSON.stringify(foul));
 const care=await api(p,{action:'care',care:'hygiene',needs:{hygiene:0}});if(care.account.needs.hygiene!==35)throw Error('Free recovery incorrect');
 results.push({earned:earned.account.lastResult,earnedCar:(await save(p)).activeVehicle,deniedLowHygiene:true,freeRecovery:true,overlayPausesCity:true});await c.close();

 const fixture=await create(true);const q=fixture.p;await q.goto(base+'/game');await q.locator('canvas').waitFor();
 await q.getByRole('button',{name:/La belle vie/}).click();const collection=q.getByRole('dialog',{name:'La belle vie à Dakar'});
 for(const [tab,item] of [['Demeures','Palais des Almadies'],['Auras','Halo Atlantique'],['Compagnons','Drone Baobab Royal'],['Boubous',null]]){
  await collection.getByRole('button',{name:tab,exact:true}).click();
  if(item)await collection.getByRole('button').filter({hasText:item}).click();
  await collection.getByRole('button',{name:/^Obtenir/}).click();await collection.getByRole('button',{name:'Équipé',exact:true}).waitFor();
 }
 await q.screenshot({path:'output/playwright/progression-luxury-desktop.png'});await q.keyboard.press('Escape');
 await q.getByRole('button',{name:'Rooftop',exact:true}).click();await q.waitForTimeout(700);
 await q.screenshot({path:'output/playwright/progression-mansion-rooftop.png'});
 const equipped=(await save(q)).luxury;if(!equipped.mansion||!equipped.aura||!equipped.companion||!equipped.boubou)throw Error('Verified equipment not bridged');
 await q.getByRole('button',{name:/Sortir dans le quartier/}).click();await q.waitForTimeout(700);
 await q.screenshot({path:'output/playwright/progression-equipped-city.png'});
 await q.setViewportSize({width:390,height:844});await q.getByRole('button',{name:/La belle vie/}).click();
 await q.screenshot({path:'output/playwright/progression-luxury-mobile.png'});
 if(await q.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Mobile overflow');
 await q.keyboard.press('Escape');await q.goto(base+'/topup');await q.getByText('Serveur local :',{exact:false}).waitFor();
 if(await q.getByRole('button',{name:'1 000 FCFA',exact:true}).isEnabled())throw Error('Local cash purchase enabled');
 const invalidPayment=await q.request.post(base+'/api/wave/webhook',{headers:{'Wave-Signature':'invalid'},data:{type:'checkout.session.completed'}});if(invalidPayment.status()<400)throw Error('Unsigned payment accepted');
 results.push({luxury:equipped,mobileOverflow:false,realPaymentsDisabledLocally:true,pageErrors:errors});await fixture.c.close();
 if(errors.length)throw Error(errors.join('; '));return results;
}
