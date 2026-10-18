async(page)=>{
 const context=await page.context().browser().newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
 await context.addInitScript(()=>{if(localStorage.getItem('mobile-progression-qa'))return;localStorage.setItem('mobile-progression-qa','1');const today=new Date().toISOString().slice(0,10);localStorage.setItem('dakarlife-character-v3',JSON.stringify({username:'Mobile QA',neighborhood:'centre-ville'}));localStorage.setItem('dakarlife-player',JSON.stringify({username:'Mobile QA',joined:true,introSeen:true,homeVisited:true,neighborhood:'centre-ville',lastRentDate:today,lastLoginDate:today,balance:50000,xp:1000,hunger:60,energy:60,hygiene:90,fun:90,social:90}));});
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://localhost:3002/game?challenge=beach-ngor');await p.getByRole('dialog').waitFor();
 const started=p.waitForResponse(r=>r.url().endsWith('/api/progression')&&r.request().method()==='POST'&&r.request().postDataJSON().action==='start');
 await p.getByRole('button',{name:'Jouer le défi',exact:true}).tap();const run=(await(await started).json()).account.run;
 await p.getByRole('button',{name:'Maintenant !',exact:true}).waitFor();
 const begin=Date.now()-await p.locator('[aria-label="Aire de jeu"]').evaluate(el=>parseFloat(el.previousElementSibling.firstElementChild.style.width)*180);
 for(let i=0;i<8;i++){const target=begin+2600+i*14000/7;await p.waitForTimeout(Math.max(0,target-Date.now()));await p.getByRole('button',{name:'Maintenant !',exact:true}).tap();}
 await p.getByRole('button',{name:'Retour au quartier',exact:true}).waitFor({timeout:10000});
 const scored=await p.evaluate(async()=>{const r=await fetch('/api/progression');return(await r.json()).account.lastResult});if(scored.score<600)throw Error('Touch scoring '+JSON.stringify(scored));
 await p.screenshot({path:'output/playwright/progression-touch-result.png'});await p.getByRole('button',{name:'Retour au quartier',exact:true}).tap();
 await p.waitForTimeout(8100);
 for(const [id,kind] of [['fashion','sequence'],['car','sort']]){
  await p.goto('http://localhost:3002/game?challenge='+id);await p.getByRole('button',{name:'Jouer le défi',exact:true}).tap();
  await p.getByLabel('Aire de jeu').waitFor();if(await p.locator('[role="dialog"] button.touch-manipulation').count()!==4)throw Error('Four pads missing '+kind);
  await p.screenshot({path:`output/playwright/progression-${kind}-mobile.png`});await p.getByRole('button',{name:'Quitter le défi',exact:true}).tap();
 }
 await p.goto('http://localhost:3002/game');await p.getByRole('button',{name:/Sortir dans le quartier/}).tap();
 await p.getByRole('button',{name:'Se déplacer en ville',exact:true}).tap();await p.getByRole('button').filter({hasText:'Café Teranga'}).tap();await p.getByRole('button',{name:/À pied/}).tap();
 await p.getByRole('button',{name:'Parler à Awa',exact:true}).waitFor({timeout:90000});await p.getByRole('button',{name:'Parler à Awa',exact:true}).tap();
 const npc=p.getByRole('region',{name:'Parler avec Awa'});await npc.scrollIntoViewIfNeeded();await npc.getByRole('button',{name:/Café Touba/}).tap();
 await p.waitForFunction(()=>JSON.parse(localStorage.getItem('dakarlife-player')).progressionApplied.careAt>0);
 await p.screenshot({path:'output/playwright/progression-npc-mobile.png'});
 await npc.getByRole('button',{name:/Travailler : jouer le défi/}).tap();await p.getByRole('dialog').waitFor();
 if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Touch overflow');
 if(errors.length)throw Error(errors.join('; '));await context.close();return {touchScore:scored.score,mechanics:['timing','sequence','sort'],npcProduct:true,npcWork:true,pageErrors:errors};
}
