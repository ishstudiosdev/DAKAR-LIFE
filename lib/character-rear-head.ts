import type { BodyCommand, BodyShape } from './character-body';
import { AFRO_CURLS } from './character-hair';

/** Rear-only skull, nape and hair, in the same 100 × 170 avatar space. */
export function characterRearHead({skin,hair,style,time=0,turn=0,cap=false}:{
  skin:string;hair:string;style:string;time?:number;turn?:number;cap?:boolean;
}):BodyShape[] {
  const shapes:BodyShape[]=[];
  const add=(commands:BodyCommand[],fill='none',stroke='#38251f',width=1,alpha=1)=>shapes.push({commands,fill,stroke,width,alpha});
  const oval=(x:number,y:number,rx:number,ry:number,fill:string,alpha=1,stroke='none',width=0)=>
    add([['M',x-rx,y],['Q',x-rx,y-ry,x,y-ry],['Q',x+rx,y-ry,x+rx,y],['Q',x+rx,y+ry,x,y+ry],['Q',x-rx,y+ry,x-rx,y],['Z']],fill,stroke,width,alpha);

  // The neck joins a rounded occiput, without a face's cheeks or pointed chin.
  add([['M',41,52],['L',59,52],['L',60,70],['Q',50,75,40,70],['Z']],skin);
  for(const x of [24,76]) {
    oval(x,41,3.2,6.5,skin,1,'#38251f',.9);
    add([['M',x,38],['Q',x+(x<50?-1:1)*1.2,41,x,44]],'none','#38251f',.7,.4);
  }
  add([['M',24,34],['Q',24,10,50,10],['Q',76,10,76,34],['Q',76,49,66,56],['Q',59,62,50,62],['Q',41,62,34,56],['Q',24,49,24,34],['Z']],skin,'#38251f',1.3);
  oval(50,62,9,3,'#38251f',.12);

  if(style==='bald') {
    add([['M',33,26],['Q',39,17,53,18],['Q',61,18,66,23]],'none','#fff4df',1.8,.15);
    add([['M',35,54],['Q',50,64,65,54]],'none','#38251f',1,.13);
  } else if(style==='afro') {
    oval(50,31,32,30,hair,1,'#241d1a',1);
    for(const curl of AFRO_CURLS)oval(curl.x,curl.y,curl.r,curl.r,hair,1,'#241d1a',.8);
    for(const [x,y] of [[35,23],[49,18],[63,25],[29,39],[44,35],[59,40],[43,51],[58,53]])
      add([['M',x-3,y+2],['Q',x-5,y-4,x,y-4],['Q',x+5,y-4,x+3,y+1]],'none','#fff4df',1,.12);
  } else {
    // A shaped hairline follows the skull down to the nape instead of a flat oval.
    add([['M',23,33],['Q',22,9,49,10],['Q',77,9,77,33],['L',75,45],['Q',73,52,65,55],['L',61,57],['Q',50,60,39,57],['L',35,55],['Q',27,52,25,45],['Z']],hair,'#241d1a',1.1);
    if(style==='braids'||style==='dreads') {
      const locs=style==='dreads',offsets=locs?[-25,-17,-9,0,9,18,25]:[-24,-16,-8,0,8,16,24];
      for(const [i,dx] of offsets.entries()) {
        const x=50+dx,w=locs?6.8:4.8,top=18+Math.abs(dx)*.28;
        const end=76-Math.abs(dx)*.2+(locs?(i%3)-1:0),sway=Math.sin(time*2+dx*.15)*.65;
        add([['M',x-w/2,top],['Q',x-w/2-1,45,x-w/2+sway,end-3],['Q',x+sway,end+2,x+w/2+sway,end-3],['Q',x+w/2+1,43,x+w/2,top],['Q',x,top-3,x-w/2,top],['Z']],hair,'#241d1a',.8);
        if(locs) add([['M',x-1,top+4],['Q',x-2,45,x-1+sway,end-5]],'none','#fff4df',1,.14);
        else for(let y=top+3;y<end-4;y+=5)
          add([['M',x-1.6,y],['L',x+1.6,y+2],['L',x-1.6,y+4]],'none','#fff4df',.7,.2);
      }
    } else {
      for(const [x,endX,endY] of [[35,28,44],[43,37,51],[50,49,54],[57,61,51],[65,72,43]])
        add([['M',x,19],['Q',x-3,31,endX,endY]],'none','#fff4df',1.1,.14);
      add([['M',34,51],['Q',50,60,66,51]],'none',skin,1.4,.16);
    }
  }
  if(cap) {
    add([['M',23,31],['Q',23,7,50,7],['Q',77,7,77,31],['L',75,42],['Q',50,47,25,42],['Z']],'#2a1810','#19130f',1.1);
    add([['M',50,9],['Q',45,21,46,35]],'none','#fff4df',.8,.15);
    add([['M',29,33],['Q',50,38,71,33]],'none','#fff4df',.8,.12);
    add([['M',43,44],['Q',43,34,50,34],['Q',57,34,57,44],['Z']],style==='bald'?skin:hair,'#19130f',.7);
    add([['M',42,41],['L',58,41],['L',58,44],['L',42,44],['Z']],'#586157','#19130f',.5);
  }
  const lean=Math.max(-1,Math.min(1,turn));
  const x=(v:number)=>50+(v-50)*(1-Math.abs(lean)*.04)+lean*2.5;
  return shapes.map(shape=>({...shape,commands:shape.commands.map((c):BodyCommand=>{
    if(c[0]==='M'||c[0]==='L')return [c[0],x(c[1]),c[2]];
    if(c[0]==='Q')return ['Q',x(c[1]),c[2],x(c[3]),c[4]];
    return c;
  })}));
}
