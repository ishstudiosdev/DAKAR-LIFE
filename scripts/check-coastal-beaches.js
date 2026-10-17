async(page)=>{
  const results=[];
  for(const [hood,name,id] of [['almadies','Plage de Ngor','ngor'],['yoff','Plage de Yoff','yoff'],['grand-theatre','Plage des champions','sport']]){
    const context=await page.context().browser().newContext({viewport:{width:1440,height:900}}),p=await context.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await context.addInitScript(hood=>{
      if(location.protocol!=='http:')return;
      const today=new Date().toISOString().slice(0,10);
      localStorage.setItem('dakarlife-character-v3',JSON.stringify({username:'Coastal Review',neighborhood:hood}));
      localStorage.setItem('dakarlife-player',JSON.stringify({username:'Coastal Review',joined:true,introSeen:true,homeVisited:true,neighborhood:hood,lastRentDate:today,lastLoginDate:today,balance:50000,xp:1000,reputation:500,hunger:90,energy:90,hygiene:90,fun:90,social:90}));
    },hood);
    await p.goto('http://localhost:3000/game');
    await p.getByRole('button',{name:/Sortir dans le quartier/}).click();await p.locator('canvas').waitFor();
    await p.getByRole('button',{name:'Se déplacer en ville',exact:true}).click();
    await p.getByRole('button').filter({hasText:name}).click();await p.getByRole('button',{name:/À pied/}).click();
    await p.getByRole('heading',{name,exact:true}).waitFor({timeout:90000});
    await p.getByRole('button',{name:'Fermer',exact:true}).click();
    await p.getByRole('button',{name:'Zoom arrière',exact:true}).click();await p.waitForTimeout(500);
    await p.screenshot({path:`output/playwright/coastal-beach-${id}.png`});
    if(errors.length)throw Error(errors.join('; '));results.push({id,arrival:true,pageErrors:errors});await context.close();
  }
  return results;
}
