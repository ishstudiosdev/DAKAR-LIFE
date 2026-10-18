async(page)=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width:1366,height:900});
  const accountReady=page.waitForResponse(r=>r.url().endsWith('/api/progression')&&r.request().method()==='GET');
  await page.reload();
  const loadedAccount=await (await accountReady).json();
  await page.getByRole('button',{name:'Ma vie à Dakar',exact:true}).click({timeout:60000});
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('dakarlife-player')));
  const journal=page.getByRole('dialog',{name:'Ma vie à Dakar'});
  await journal.getByRole('button',{name:'Mon parcours',exact:true}).click();
  await journal.getByRole('button',{name:'Jouer le défi',exact:true}).first().click();
  const challenge=page.getByRole('dialog').filter({has:page.getByRole('heading',{name:'Négocier un lot au marché',exact:true})});
  const abandon=challenge.getByRole('button',{name:'Abandonner la manche précédente',exact:true});
  if(loadedAccount.account?.run)await abandon.click();
  await challenge.getByRole('button',{name:'Jouer le défi',exact:true}).click();
  const started=Date.now();let armed=true;
  while(Date.now()-started<19000){
    const area=challenge.locator('[aria-label="Aire de jeu"]');
    if(await area.count()){
      const text=await area.innerText(),due=text.includes('0 s avant le geste');
      if(due&&armed){const lane=['●','▲','◆','■'].findIndex(s=>text.includes(s));if(lane>=0)await page.keyboard.press(String(lane+1));armed=false;}
      if(!due)armed=true;
    }
    await page.waitForTimeout(65);
  }
  await challenge.getByRole('button',{name:'Retour au quartier',exact:true}).waitFor({timeout:30000});
  await challenge.getByRole('button',{name:'Retour au quartier',exact:true}).click();
  await page.waitForFunction(previous=>JSON.parse(localStorage.getItem('dakarlife-player')).journey.work.commerce===previous+1,before.journey.work.commerce);
  await page.getByRole('button',{name:'Ma vie à Dakar',exact:true}).click();
  await journal.getByRole('button',{name:'Y aller',exact:true}).first().click();
  await page.getByRole('button',{name:'Parler à Fatou',exact:true}).click({timeout:90000});
  const missions=page.locator('section[aria-label="Activités du quartier"]');
  await missions.getByRole('button').click();
  await page.waitForFunction(previous=>JSON.parse(localStorage.getItem('dakarlife-player')).journey.work.commerce===previous+2,before.journey.work.commerce,{timeout:40000});
  const close=page.getByRole('button',{name:'Fermer',exact:true});if(await close.count())await close.click();
  await page.getByRole('button',{name:'Ma vie à Dakar',exact:true}).click();
  await journal.getByRole('button',{name:'Mes affaires',exact:true}).click();
  const ready=await page.evaluate(()=>JSON.parse(localStorage.getItem('dakarlife-player')));
  if(ready.journey.businesses.commerce.order.done!==2)throw Error('Both activities must fulfill the paid business order');
  const revenue=ready.journey.businesses.commerce.order.revenue;
  await journal.getByRole('button',{name:'Livrer la commande',exact:true}).click();
  await page.waitForFunction(()=>!JSON.parse(localStorage.getItem('dakarlife-player')).journey.businesses.commerce.order);
  const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('dakarlife-player')));
  if(after.balance!==ready.balance+revenue)throw Error('Delivery wallet settlement mismatch');
  if(after.journey.businesses.commerce.orders!==1)throw Error('Delivery count mismatch');
  await page.setViewportSize({width:390,height:844});
  await journal.getByRole('button',{name:'Mon parcours',exact:true}).click();
  await page.screenshot({path:'output/playwright/journey-mobile-confirmed.png'});
  const heading=await journal.getByRole('heading',{name:'Quel chemin veux-tu tracer ?'}).boundingBox();
  if(!heading||heading.y<130)throw Error('Page title must be visible below mobile navigation');
  await page.keyboard.press('Escape');
  if(errors.length)throw Error(errors.join('\n'));
  return{scoredChallengeAdvancesCareer:true,timedMissionAdvancesCareer:true,businessOrderFulfilled:true,deliveryRevenue:revenue,pageErrors:errors};
}
