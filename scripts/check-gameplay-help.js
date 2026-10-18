async (page) => {
  const errors=[],results=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:1366,height:900});
  await page.evaluate(()=>{
    const now=Date.now(),today=new Date().toISOString().slice(0,10);
    const journey={version:1,started:now,selected:'commerce',work:{commerce:3},trust:{commerce:12},chapters:{},choices:{},milestones:[],businesses:{},event:{key:String(Math.floor(now/(3*86400000))),done:0,claimed:false},projects:{cour:2},completed:[],support:'cour',personal:[],receipts:[],greetings:{},friends:[],helped:[],gatherings:0,hostedDay:'',journal:[]};
    localStorage.setItem('dakarlife-character-v3',JSON.stringify({username:'Aminata QA',neighborhood:'sandaga'}));
    localStorage.setItem('dakarlife-player',JSON.stringify({username:'Aminata QA',joined:true,introSeen:true,homeVisited:true,neighborhood:'sandaga',lastRentDate:today,lastLoginDate:today,balance:150000,xp:1000,reputation:500,hunger:90,energy:90,hygiene:90,fun:70,social:70,inventory:['iso-table','iso-plant'],homeLayout:[{id:'iso-table',x:7,y:4,rotation:0},{id:'iso-plant',x:1,y:5,rotation:0}],journey}));
  });
  await page.reload();
  await page.getByRole('button',{name:'Aide : Argent et progression',exact:true}).click({timeout:60000});
  const help=page.locator('dialog[open]');
  await help.getByRole('heading',{name:'Argent et progression'}).waitFor();
  await page.keyboard.press('Escape');
  if(await help.count())throw Error('Escape did not close help');
  if(!await page.getByRole('button',{name:'Aide : Argent et progression',exact:true}).evaluate(el=>el===document.activeElement))throw Error('Help focus not restored');
  for(const title of ['Se déplacer','Tes besoins']){
    await page.getByRole('button',{name:'Aide : '+title,exact:true}).click();
    await help.getByRole('heading',{name:title,exact:true}).waitFor();
    await help.getByRole('button',{name:'J’ai compris'}).click();
  }
  await page.screenshot({path:'output/playwright/help-world.png'});
  await page.getByRole('button',{name:'Ma vie à Dakar',exact:true}).click();
  const journal=page.getByRole('dialog',{name:'Ma vie à Dakar',exact:true});
  const titles=['Construire ton parcours','Faire connaissance','Tenir une affaire','Les rendez-vous du quartier','Agir pour ton quartier','Recevoir et rendre visite'];
  const sections=['Mon parcours','Mes liens','Mes affaires','Le rendez-vous','Nos projets','Chez les voisins'];
  for(let i=0;i<sections.length;i++){
    await journal.getByRole('navigation').getByRole('button',{name:sections[i],exact:true}).click();
    await journal.getByRole('button',{name:'Aide : '+titles[i],exact:true}).click();
    await help.getByRole('heading',{name:titles[i],exact:true}).waitFor();
    await page.keyboard.press('Tab');
    if(!await help.evaluate(el=>el.contains(document.activeElement)))throw Error('Focus escaped help');
    await page.keyboard.press('Escape');
    if(!await journal.isVisible())throw Error('Closing help closed parent journal');
  }
  await page.setViewportSize({width:390,height:844});
  await journal.getByRole('button',{name:'Aide : Recevoir et rendre visite',exact:true}).click();
  if(await help.evaluate(el=>el.scrollWidth>el.clientWidth))throw Error('Help horizontal overflow');
  await page.screenshot({path:'output/playwright/help-mobile.png'});
  await help.getByRole('button',{name:'J’ai compris'}).click();
  await journal.getByRole('button',{name:'Fermer le carnet'}).click();
  await page.setViewportSize({width:1366,height:900});
  console.log(JSON.stringify({helpTopics:9,nestedEscape:true,focusRestored:true,mobileOverflow:false,errors}));
  if(errors.length)throw Error(errors.join('\n'));
}
