async(page)=>{
  const context=await page.context().browser().newContext({viewport:{width:1440,height:900},deviceScaleFactor:2});
  const p=await context.newPage(),errors=[],receipts=[];
  p.on('pageerror',e=>errors.push(e.message));
  // Exercise real client checkout without consuming anyone's finite stock.
  await context.route('**/api/vehicles',async route=>{
    const request=route.request();
    if(request.method()==='POST'){receipts.push(request.postDataJSON());return route.fulfill({json:{ok:true,serial:7}});}
    return route.fulfill({json:{available:true,scope:'browser-test',stock:{}}});
  });
  await context.route('**/api/clothing',async route=>{
    const request=route.request();
    if(request.method()==='POST'){receipts.push(request.postDataJSON());return route.fulfill({json:{ok:true,serial:8}});}
    return route.fulfill({json:{available:true,scope:'browser-test',stock:{}}});
  });
  await context.addInitScript(()=>{
    const today=new Date().toISOString().slice(0,10);
    if(localStorage.getItem('collection-qa'))return;
    localStorage.setItem('collection-qa','1');
    localStorage.setItem('dakarlife-character-v3',JSON.stringify({username:'Collection QA',neighborhood:'plateau'}));
    localStorage.setItem('dakarlife-player',JSON.stringify({username:'Collection QA',joined:true,introSeen:true,homeVisited:true,neighborhood:'plateau',lastRentDate:today,lastLoginDate:today,balance:3000000,xp:1000,reputation:500,hunger:90,energy:90,hygiene:90,fun:90,social:90,inventory:['car-504'],activeVehicle:'car-504',vehicleFuel:{'car-504':100}}));
    const proto=WebGL2RenderingContext.prototype,clear=proto.clear;
    proto.clear=function(...args){window.__collectionFrames=(window.__collectionFrames||0)+1;this.canvas.__qaFrames=(this.canvas.__qaFrames||0)+1;return clear.apply(this,args);};
  });
  const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dakarlife-player')));
  const travel=async name=>{
    await p.getByRole('button',{name:'Se déplacer en ville',exact:true}).click();
    await p.getByRole('button').filter({hasText:name}).click();
    await p.getByRole('button',{name:/À pied/}).click();
  };
  await p.goto('http://localhost:3000/game');
  await p.getByRole('button',{name:/Sortir dans le quartier/}).click();
  await p.locator('canvas').waitFor();
  if(!(await save()).inventory.includes('car-edition-sunu-light-blue'))throw Error('Legacy garage not migrated');
  await travel('Garage Mamadou');
  await p.getByRole('button',{name:'Parler à Mamadou',exact:true}).waitFor({timeout:90000});
  await p.getByRole('button',{name:'Parler à Mamadou',exact:true}).click();
  await p.getByRole('heading',{name:'Choisis ta route'}).waitFor({timeout:30000});
  await p.locator('button').filter({hasText:'Corniche GT'}).first().click();
  await p.getByRole('button',{name:/Or · niveau 3/}).click();
  await p.waitForTimeout(500);
  const before=(await save()).balance;
  await p.getByRole('button',{name:/Acheter ·/}).click();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('dakarlife-player')).inventory.includes('car-edition-corniche-gold'));
  const carSave=await save();
  if(carSave.balance!==before-1800000||carSave.vehicleSerials['car-edition-corniche-gold']!==7)throw Error('Vehicle debit/receipt mismatch');
  await p.getByRole('button',{name:'Avant gauche',exact:true}).click();
  await p.waitForTimeout(300);
  const carPreview=p.locator('canvas').last(),previewFrames=await carPreview.evaluate(c=>c.__qaFrames);
  await p.waitForTimeout(600);
  if(!previewFrames||await carPreview.evaluate(c=>c.__qaFrames)!==previewFrames)throw Error('Static car preview keeps rendering');
  await p.screenshot({path:'output/playwright/collections-garage-desktop.png'});
  await p.getByRole('button',{name:'Retour dans le garage',exact:true}).click();
  await p.getByRole('button',{name:/Sortir de la boutique/}).click();
  await p.getByRole('button',{name:'Se déplacer en ville',exact:true}).click();
  await p.getByRole('button').filter({hasText:'Atelier Ndeye'}).click();
  await p.getByRole('button',{name:/Corniche GT/}).click();
  await p.getByRole('button',{name:'Parler à Ndeye',exact:true}).waitFor({timeout:90000});
  if(!((await save()).vehicleFuel['car-edition-corniche-gold']<100))throw Error('Restored prestige car did not consume fuel');
  await p.getByRole('button',{name:'Parler à Ndeye',exact:true}).click();
  await p.getByRole('button',{name:/Entrer dans la cabine/}).click();
  await p.getByRole('button',{name:'Femmes',exact:true}).click();
  await p.getByRole('button').filter({hasText:'Ndar · Blanc prestige'}).click();
  await p.getByRole('button',{name:'Dos',exact:true}).click();
  await p.getByRole('button',{name:'Marche',exact:true}).click();
  await p.locator('canvas').last().scrollIntoViewIfNeeded();
  await p.screenshot({path:'output/playwright/collections-boubou-preview.png'});
  const clothesBefore=(await save()).balance;
  await p.getByRole('button',{name:/Acheter/}).click();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('dakarlife-player')).outfit==='boubou-ndar-white');
  const clothesSave=await save();
  if(clothesSave.balance!==clothesBefore-40000||clothesSave.clothingSerials['boubou-ndar-white']!==8)throw Error('Boubou debit/receipt mismatch');
  await p.screenshot({path:'output/playwright/collections-boubou-desktop.png'});
  await p.setViewportSize({width:390,height:844});
  await p.screenshot({path:'output/playwright/collections-boubou-mobile.png'});
  const resolutions=await p.locator('canvas').evaluateAll(cs=>cs.map(c=>c.width/c.getBoundingClientRect().width));
  // Preview canvases fit their own fixed aspect ratio; inspect backing sizes separately.
  const sizes=await p.locator('canvas').evaluateAll(cs=>cs.map(c=>({width:c.width,height:c.height})));
  if(sizes.some(c=>c.width>2200||c.height>1400))throw Error('Canvas backing budget exceeded');
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
  await p.waitForTimeout(200);const paused=await p.evaluate(()=>window.__collectionFrames);
  await p.waitForTimeout(600);if(await p.evaluate(()=>window.__collectionFrames)!==paused)throw Error('A preview keeps rendering while hidden');
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
  await p.getByRole('button',{name:'Remettre ma tenue de départ · gratuit',exact:true}).click();
  if((await save()).outfit==='boubou-ndar-white')throw Error('Starting outfit not restored');
  if(errors.length)throw Error(errors.join('; '));
  await context.close();
  return {legacyMigration:true,carCheckout:true,prestigeDrive:true,boubouCheckout:true,previewRotation:true,staticCarPreview:true,previewWalk:true,hiddenPause:true,startingOutfit:true,receipts,pageErrors:errors,resolutions};
}
