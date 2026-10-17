async(page)=>{
  const browser=page.context().browser(),results=[];
  for(const mobile of [false,true]){
    const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:mobile?3:2,isMobile:mobile,hasTouch:mobile});
    await context.addInitScript(()=>{
      for(const kind of ['WebGLRenderingContext','WebGL2RenderingContext']){
        const proto=window[kind]?.prototype;if(!proto)continue;
        const clear=proto.clear;if(clear.__budgetHook)continue;
        const wrapped=function(...args){window.__testRenderFrames=(window.__testRenderFrames||0)+1;return clear.apply(this,args)};
        wrapped.__budgetHook=true;proto.clear=wrapped;
      }
      const today=new Date().toISOString().slice(0,10);
      localStorage.setItem('dakarlife-character-v3',JSON.stringify({username:'Browser Budget',neighborhood:'centre-ville'}));
      localStorage.setItem('dakarlife-player',JSON.stringify({username:'Browser Budget',joined:true,introSeen:true,homeVisited:true,neighborhood:'centre-ville',lastRentDate:today,lastLoginDate:today,balance:50000,xp:1000,hunger:90,energy:90,hygiene:90,fun:90,social:90}));
    });
    const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto('http://localhost:3000/game');await p.getByRole('button',{name:/Sortir dans le quartier/}).click();
    await p.locator('canvas').waitFor();await p.waitForTimeout(2000);
    const budget=await p.evaluate(()=>{const c=document.querySelector('canvas');return{resolution:c.width/c.getBoundingClientRect().width,coarse:matchMedia('(pointer: coarse)').matches,debugHook:!!window.__pixi,frames:window.__testRenderFrames||0}});
    if(budget.resolution>1.51||budget.resolution<1)throw Error('Canvas resolution budget '+JSON.stringify(budget));
    if(budget.debugHook)throw Error('Production debug hook remains');
    await p.waitForTimeout(2200);const frames=await p.evaluate(()=>window.__testRenderFrames||0),fps=(frames-budget.frames)/2.2;
    if(fps<=2||fps>(budget.coarse?30:45)*1.15)throw Error('Unexpected render frequency '+fps);
    await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'))});
    await p.waitForTimeout(200);const paused=await p.evaluate(()=>window.__testRenderFrames||0);
    await p.waitForTimeout(700);if(await p.evaluate(()=>window.__testRenderFrames||0)!==paused)throw Error('Rendering continues while hidden');
    await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(700);
    if(await p.evaluate(()=>window.__testRenderFrames||0)<=paused)throw Error('Rendering failed to resume');
    await p.getByRole('button',{name:'Tourner la caméra à droite',exact:true}).click();await p.waitForTimeout(500);
    await p.screenshot({path:`output/playwright/browser-budget-${mobile?'mobile':'desktop'}.png`});
    if(errors.length)throw Error(errors.join('; '));results.push({mobile,...budget,fps,hiddenPause:true,resume:true,pageErrors:errors});await context.close();
  }
  return results;
}
