async(page)=>{
  await page.goto('about:blank');
  const context=await page.context().browser().newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  await context.addInitScript(()=>{
    const NativeDate=Date,offset=NativeDate.parse('2026-10-17T18:00:00Z')-NativeDate.now();
    function GameDate(...args){if(!new.target)return new NativeDate(NativeDate.now()+offset).toString();return args.length?new NativeDate(...args):new NativeDate(NativeDate.now()+offset);}
    Object.setPrototypeOf(GameDate,NativeDate);GameDate.prototype=NativeDate.prototype;GameDate.now=()=>NativeDate.now()+offset;window.Date=GameDate;
    const today=new Date().toISOString().slice(0,10);
    localStorage.setItem('dakarlife-character-v3',JSON.stringify({username:'Phone Review',neighborhood:'grand-theatre'}));
    localStorage.setItem('dakarlife-player',JSON.stringify({username:'Phone Review',joined:true,introSeen:true,homeVisited:true,neighborhood:'grand-theatre',lastRentDate:today,lastLoginDate:today,balance:50000,xp:1000,reputation:500,hunger:90,energy:90,hygiene:90,fun:90,social:90}));
  });
  const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://localhost:3000/game');
  await p.getByRole('button',{name:/Sortir dans le quartier/}).tap();await p.locator('canvas').waitFor();await p.waitForTimeout(1200);
  await p.getByRole('button',{name:'Se déplacer en ville',exact:true}).tap();
  await p.getByRole('button').filter({hasText:'Plage des champions'}).tap();await p.getByRole('button',{name:/À pied/}).tap();
  await p.getByRole('heading',{name:'Plage des champions',exact:true}).waitFor({timeout:90000});
  await p.locator('section[aria-label="Activités du quartier"]').getByRole('button').tap();await p.getByRole('button',{name:'Fermer',exact:true}).tap();
  await p.waitForTimeout(500);await p.getByRole('button',{name:'Couper le son',exact:true}).tap();
  await p.getByRole('button',{name:'Activer le son',exact:true}).waitFor();await p.getByRole('button',{name:'Activer le son',exact:true}).tap();
  await p.getByRole('button',{name:'Tourner la caméra à droite',exact:true}).tap();
  await p.waitForTimeout(500);await p.screenshot({path:'output/playwright/city-life-mobile-final-active.png'});
  const resolution=await p.locator('canvas').evaluate(c=>c.width/c.getBoundingClientRect().width);
  if(resolution>1.51)throw Error('Phone resolution budget exceeded');
  await p.waitForFunction(()=>!!JSON.parse(localStorage.getItem('dakarlife-player')).cityActivityHistory?.['beach-sport:mission'],{},{timeout:35000});
  await p.getByRole('button',{name:'Se déplacer en ville',exact:true}).tap();
  await p.getByRole('button').filter({hasText:'Chez toi'}).tap();await p.getByRole('button',{name:/À pied/}).tap();
  await p.getByRole('button',{name:/Sortir dans le quartier/}).waitFor({timeout:90000});await p.waitForTimeout(600);
  await p.screenshot({path:'output/playwright/city-life-mobile-final-home.png'});
  if(errors.length)throw Error(errors.join('; '));await context.close();return{touch:true,dpr:3,resolution,activeMuteAndCamera:true,beachRewards:true,automaticHomeEntry:true,pageErrors:errors};
}
