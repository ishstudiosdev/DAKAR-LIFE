async(page)=>{
  const errors=[],results=[];page.on('pageerror',e=>errors.push(e.message));
  await page.context().addInitScript(()=>{
    if(location.protocol!=='http:'&&location.protocol!=='https:')return;
    const NativeDate=Date,offset=NativeDate.parse('2026-10-17T18:00:00Z')-NativeDate.now();
    function GameDate(...args){if(!new.target)return new NativeDate(NativeDate.now()+offset).toString();return args.length?new NativeDate(...args):new NativeDate(NativeDate.now()+offset);}
    Object.setPrototypeOf(GameDate,NativeDate);GameDate.prototype=NativeDate.prototype;GameDate.now=()=>NativeDate.now()+offset;window.Date=GameDate;
    const today=new Date().toISOString().slice(0,10),hood=new URL(location.href).searchParams.get('hood')||'centre-ville';
    localStorage.setItem('dakarlife-character-v3',JSON.stringify({username:'City Life Review',neighborhood:hood}));
    localStorage.setItem('dakarlife-player',JSON.stringify({username:'City Life Review',joined:true,introSeen:true,homeVisited:true,neighborhood:hood,lastRentDate:today,lastLoginDate:today,balance:1500000,xp:1000,reputation:500,hunger:90,energy:90,hygiene:90,fun:90,social:90,inventory:['car-504'],activeVehicle:'car-504',vehicleFuel:{'car-504':100}}));
    window.__qaAudio={osc:0,noise:0};
    if(window.AudioContext)for(const [method,key]of [['createOscillator','osc'],['createBufferSource','noise']]) {
      const original=AudioContext.prototype[method];AudioContext.prototype[method]=function(...args){window.__qaAudio[key]++;return original.apply(this,args);};
    }
  });
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('dakarlife-player')));
  const ready=async()=>{await page.locator('canvas').waitFor({timeout:90000});await page.waitForTimeout(1400);};
  await page.setViewportSize({width:1440,height:900});await page.goto('http://localhost:3000/game');
  await page.getByRole('button',{name:/Sortir dans le quartier/}).click();await ready();
  await page.screenshot({path:'output/playwright/city-life-street-ready.png'});
  await page.mouse.move(1100,500);await page.waitForTimeout(600);await page.screenshot({path:'output/playwright/city-life-hover-ready.png'});
  const cursor=await page.locator('canvas').evaluate(c=>getComputedStyle(c.parentElement).cursor);
  if(cursor!=='pointer')throw Error('Building hover did not activate: '+cursor);
  await page.mouse.click(1100,500);
  await page.getByRole('button',{name:'Parler à Awa',exact:true}).waitFor({timeout:90000});await page.waitForTimeout(600);
  await page.mouse.click(680,479);
  await page.getByRole('button',{name:/Trois fatayas/}).waitFor({timeout:30000});
  const before=await save(),audioBefore=await page.evaluate(()=>window.__qaAudio.osc);
  await page.getByRole('button',{name:/Trois fatayas/}).click();
  await page.waitForTimeout(800);await page.screenshot({path:'output/playwright/city-life-eating.png'});
  const after=await save(),audioAfter=await page.evaluate(()=>window.__qaAudio.osc);
  if(after.balance!==before.balance-1500||audioAfter-audioBefore<3)throw Error('Purchase failed to charge/play till bell');
  await page.waitForTimeout(4500);
  await page.getByRole('button',{name:'Fermer',exact:true}).click();
  await page.getByRole('button',{name:/Sortir de la boutique/}).click();
  await page.getByRole('button',{name:'Mode de déplacement : marche',exact:true}).waitFor({timeout:30000});
  await page.getByRole('button',{name:'Mode de déplacement : marche',exact:true}).click();await page.waitForTimeout(700);
  await page.mouse.click(203,400);
  await page.getByRole('button',{name:'Parler à Rama',exact:true}).waitFor({timeout:90000});
  if(!((await save()).vehicleFuel['car-edition-sunu-light-blue']<100))throw Error('Building selection did not drive');
  await page.screenshot({path:'output/playwright/city-life-drive-arrival.png'});
  results.push({directWalkEntry:true,directDriveEntry:true,hover:true,purchaseSound:true,seatedEating:true});
  for(const [id,hood,name,mobile]of [
    ['beach-ngor','almadies','Plage de Ngor',false],
    ['beach-yoff','yoff','Plage de Yoff',false],
    ['beach-sport','grand-theatre','Plage des champions',true],
  ]) {
    await page.setViewportSize(mobile?{width:390,height:844}:{width:1440,height:900});
    await page.goto('http://localhost:3000/game?hood='+hood);
    await page.getByRole('button',{name:/Sortir dans le quartier/}).click();await ready();
    await page.getByRole('button',{name:'Se déplacer en ville',exact:true}).click();
    await page.getByRole('button').filter({hasText:name}).click();await page.getByRole('button',{name:/À pied/}).click();
    await page.getByRole('heading',{name,exact:true}).waitFor({timeout:90000});
    const start=await save(),mission=page.locator('section[aria-label="Activités du quartier"]');
    await mission.getByRole('button').click();
    await page.getByRole('button',{name:'Fermer',exact:true}).click();
    await page.waitForTimeout(900);await page.screenshot({path:`output/playwright/city-life-${id}.png`});
    if(id==='beach-ngor'||mobile) {
      await page.getByRole('button',{name:'Couper le son',exact:true}).click();await page.waitForTimeout(350);
      const count=await page.evaluate(()=>window.__qaAudio.noise);await page.waitForTimeout(1100);
      if(await page.evaluate(()=>window.__qaAudio.noise)!==count)throw Error('Muted action kept scheduling audio');
      await page.getByRole('button',{name:'Activer le son',exact:true}).click();
      await page.waitForTimeout(1150);if(await page.evaluate(()=>window.__qaAudio.noise)<=count)throw Error('Action audio failed to resume');
    }
    await page.waitForFunction(id=>!!JSON.parse(localStorage.getItem('dakarlife-player')).cityActivityHistory?.[id+':mission'],id,{timeout:35000});
    const done=await save();if(done.balance<=start.balance||done.xp<=start.xp||done.reputation<=start.reputation)throw Error('Beach rewards failed');
    await page.getByRole('button',{name:'Tourner la caméra à droite',exact:true}).click();await page.waitForTimeout(400);
    await page.screenshot({path:`output/playwright/city-life-${id}-rotated.png`});
    results.push({id,mobile,rewards:true,rotation:true});
  }
  if(errors.length)throw Error(errors.join('; '));return{results,pageErrors:errors};
}
