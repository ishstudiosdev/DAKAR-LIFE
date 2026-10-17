async(page)=>{
  const errors=[],results=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().addInitScript(()=>{
    // Advance the wall clock into daytime without replacing animation timers.
    const NativeDate=Date,offset=NativeDate.parse('2026-10-17T18:00:00Z')-NativeDate.now();
    function GameDate(...args){if(!new.target)return new NativeDate(NativeDate.now()+offset).toString();return args.length?new NativeDate(...args):new NativeDate(NativeDate.now()+offset);}
    Object.setPrototypeOf(GameDate,NativeDate);GameDate.prototype=NativeDate.prototype;GameDate.now=()=>NativeDate.now()+offset;window.Date=GameDate;
    const today=new Date().toISOString().slice(0,10),hood=new URL(location.href).searchParams.get('hood')||'centre-ville';
    localStorage.setItem('dakarlife-character-v3',JSON.stringify({username:'Interior Review',neighborhood:hood}));
    localStorage.setItem('dakarlife-player',JSON.stringify({username:'Interior Review',joined:true,introSeen:true,homeVisited:true,neighborhood:hood,lastRentDate:today,lastLoginDate:today,balance:1500000,xp:1000,reputation:500,hunger:90,energy:90,hygiene:90,fun:90,social:90}));
  });
  const cases=[
    ['arcade','centre-ville','Pixel Dakar','Ibra',false],
    ['cafe','centre-ville','Café Teranga','Awa',false],
    ['salon','centre-ville','Salon Marième','Marième',true],
    ['fashion','sandaga','Atelier Ndeye','Ndeye',false],
    ['garage','plateau','Garage Mamadou','Mamadou',false],
    ['furniture','almadies','Maison & Teranga','Moussa',false],
    ['surf','almadies','Nautilus Surf Club','Lamine',true],
    ['boat','yoff','Atelier des pirogues','Cheikh',false],
    ['theatre','grand-theatre','Grand Théâtre','Coumba',false],
    ['cinema','grand-theatre','Cinéma Étoile','Moussa Sène',true],
  ];
  for(const [id,hood,name,seller,mobile]of cases) {
    await page.setViewportSize(mobile?{width:390,height:844}:{width:1440,height:900});
    await page.goto('http://localhost:3000/game?hood='+hood);
    await page.getByRole('button',{name:/Sortir dans le quartier/}).click();
    await page.getByRole('button',{name:'Se déplacer en ville',exact:true}).click();
    await page.getByRole('button').filter({hasText:name}).filter({hasText:seller}).click();
    await page.getByRole('button',{name:/À pied/}).click();
    await page.getByRole('button',{name:'Parler à '+seller,exact:true}).waitFor({timeout:90000});
    await page.waitForTimeout(1000);
    const canvas=await page.locator('canvas').evaluate(c=>({resolution:c.width/c.getBoundingClientRect().width}));
    if(canvas.resolution>1.51)throw Error('Resolution budget exceeded');
    await page.screenshot({path:`output/playwright/interior-${id}-${mobile?'mobile':'desktop'}.png`});
    if(id==='arcade') {
      // Tap the rendered activity sign, exercising canvas hit bounds and routing.
      await page.mouse.click(659,529);
    } else await page.getByRole('button',{name:'Parler à '+seller,exact:true}).click();
    const missions=page.locator('section[aria-label="Activités du quartier"]');
    await missions.waitFor({timeout:30000});
    if(id==='arcade') {
      const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('dakarlife-player')));
      await missions.getByRole('button').click();
      await page.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem('dakarlife-player')).cityActivityHistory||{}).length>0,{},{timeout:35000});
      const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('dakarlife-player')));
      if(after.balance<=before.balance||after.xp<=before.xp||after.reputation<=before.reputation)throw Error('Interior activity failed to settle rewards');
    }
    // Close panels through their shared close control, then rotate and exit.
    const close=page.getByRole('button',{name:'Fermer',exact:true});
    if(await close.count())await close.click();
    else {const back=page.getByRole('button',{name:/Retour à la salle/});if(await back.count())await back.click();}
    await page.getByRole('button',{name:'Tourner la caméra à droite',exact:true}).click();
    await page.waitForTimeout(500);
    await page.screenshot({path:`output/playwright/interior-${id}-rotated.png`});
    await page.getByRole('button',{name:/Sortir de la boutique/}).click();
    await page.getByRole('button',{name:/Sortir de la boutique/}).waitFor({state:'hidden',timeout:30000});
    results.push({id,mobile,entry:true,activityPanel:true,rotation:true,exit:true});
    console.log('Reviewed interior: '+id);
  }
  if(errors.length)throw Error(errors.join('; '));
  return{results,activityRewards:true,pageErrors:errors};
}
