import type { BodyCommand, BodyShape } from "./character-body";
import { boubouDesign } from "./boubou-catalog";

export function boubouBody(options: {
  skin: string; cloth: string; outfit?: string; back?: boolean; stride?: number;
  build?: number; facing?: number; side?: boolean; seat?: number; eating?: boolean; sip?: number;
  gesture?: "none" | "wave" | "phone"; gestureAmount?: number; wavePhase?: number;
  action?: string; actionPhase?: number;
}): BodyShape[] | null {
  const design = boubouDesign(options.outfit);
  if (!design) return null;
  const { skin, back = false, stride = 0, build = 1, side: profile = false, facing = 1, seat = 0 } = options;
  const female = design.gender === "female";
  const cloth = design.cloth, thread = design.thread, ink = "#342d2a";
  const shapes: BodyShape[] = [];
  const add = (commands: BodyCommand[], fill = "none", stroke = ink, width = 1.1, alpha = 1) => shapes.push({ commands, fill, stroke, width, alpha });
  const path = (points: number[][], fill = "none", stroke = ink, width = 1.1, alpha = 1) =>
    add([...points.map((p, i) => [i ? "L" : "M", p[0], p[1]] as BodyCommand), ["Z"]], fill, stroke, width, alpha);
  const line = (x:number, y:number, x2:number, y2:number, color = thread, width = 1.5, alpha = 1) =>
    add([["M", x, y], ["L", x2, y2]], "none", color, width, alpha);
  const diamond = (x:number, y:number, rx:number, ry:number, width = 1.5) =>
    path([[x,y-ry],[x+rx,y],[x,y+ry],[x-rx,y]], "none", thread, width);
  const oval = (x:number,y:number,rx:number,ry:number,fill:string,stroke="none",width=0) =>
    add([["M",x-rx,y],["Q",x-rx,y-ry*1.4,x,y-ry],["Q",x+rx,y-ry*1.4,x+rx,y],["Q",x+rx,y+ry*1.4,x,y+ry],["Q",x-rx,y+ry*1.4,x-rx,y],["Z"]],fill,stroke,width);
  const handsActive = !!options.action || !!options.eating || (options.gesture !== 'none' && (options.gestureAmount ?? 0) > .01);
  const hands = () => {
    if (!handsActive) return;
    for (const side of [-1,1]) {
      const beat=Math.sin((options.actionPhase??0)+side*.8), action=options.action;
      let wx=50+side*(13+beat*3), wy=97+beat*4, ey=94;
      if(['type','craft','cook','shop','read'].includes(action??'')){wx=50+side*(12+beat*2);wy=100+beat*3;}
      if(['repair','paint','garden','fish'].includes(action??'')){wx=50+side*(20+beat*5);wy=91+beat*12;}
      if(['train','dance','perform','skate','surf'].includes(action??'')){wx=50+side*(25+beat*8);wy=action==='train'?71+beat*11:91+beat*13;ey=86+beat*5;}
      if(action==='relax'){wx=50+side*(22+beat*3);wy=54+beat*8;ey=69;}
      if(action==='photo'){wx=50+side*10;wy=55;ey=82;}
      if(action==='style'||action==='wash'){wx=50+side*20;wy=54+beat*8;ey=83;}
      if(options.eating){wx=side===1?60+facing*7:37;wy=side===1?100-(options.sip??0)*42:110;}
      if(options.gesture==='wave'&&side===1){wx=74+Math.sin(options.wavePhase??0)*6;wy=49+Math.cos(options.wavePhase??0)*4;ey=75;}
      if(options.gesture==='phone'){wx=50+side*5;wy=92;ey=100;}
      const shoulder=50+side*20*build, ex=50+side*25*build;
      add([['M',shoulder-6,77],['Q',ex-6,ey,wx-5,wy-2],['L',wx+5,wy+2],['Q',ex+7,ey,shoulder+6,78],['Z']],cloth);
      line(wx-5,wy-2,wx+5,wy+2,thread,1.6);
      oval(wx,wy+3,4,5,skin,ink,.8);
    }
  };

  // Matching trousers and actual animated feet, rather than the game's jeans.
  for (const side of [-1, 1]) {
    const x = 50 + side * 8;
    const footX = x + stride * side * .3 + facing * seat * 28, footY = 155 + stride * side * .45;
    const kneeX = x + facing * seat * 26, kneeY = 134 - seat * 16;
    path([[x-7,106],[x+7,106],[kneeX+5,kneeY],[footX+5,footY],[footX-5,footY],[kneeX-5,kneeY]], cloth);
    line(x-3,120,footX-2,footY-2,design.light,.8,.55);
    if (back) {
      path([[footX-5,footY-2],[footX+5,footY-2],[footX+6,footY+6],[footX-6,footY+6]], "#e9dbc1");
      line(footX,footY-1,footX,footY+3,ink,.8);
    } else add([["M",footX-5,footY-2],["L",footX+4,footY-2],["L",footX+6,footY+2],
      ["Q",footX+11,footY+3,footX+9,footY+7],["L",footX-7,footY+7],
      ["Q",footX-9,footY+3,footX-5,footY-2],["Z"]], "#e9dbc1");
    line(footX-6,footY+5,footX+(back ? 6 : 8),footY+5,ink,.7);
    if (!back) add([["M",footX-4,footY],["Q",footX,footY-2,footX+4,footY+1]],"none",thread,1.2);
  }
  if(back)hands();
  path([[43,60],[57,60],[57,74],[50,81],[43,74]],skin);
  const left = 50 - 22 * build, right = 50 + 22 * build;
  const hem = design.length - seat * (female ? 12 : 20), sway = stride * .16;
  // Women's pagne is a separate full-length lower layer, visible under the boubou.
  if (female) {
    add([["M",left+2,107],["L",right-2,107],["L",right+3+sway,154],
      ["Q",50+sway,158,left-3+sway,154],["Z"]],cloth);
    add([["M",left-2+sway,151],["Q",50+sway,155,right+2+sway,151]],"none",thread,1.6);
  }
  if (profile) {
    // Dedicated side drape: the far sleeve/hand are occluded, and only the
    // edge of the chest embroidery is visible along the forward seam.
    add([["M",43,72],["L",29,79],["Q",24,97,28,112],["L",24+sway,hem],
      ["Q",51+sway,hem+6,79+sway,hem],["L",72,108],["Q",77,84,57,72],["Z"]],cloth);
    add([["M",33,83],["Q",32,111,36+sway,hem-1],["L",45+sway,hem+1],
      ["Q",41,105,33,83],["Z"]],design.light,"none",0,.22);
    line(72,89,74,hem-7,ink,.8,.28);
    line(69,78,72,105,thread,1.3);
    add([["M",27+sway,hem-2],["Q",51+sway,hem+3,77+sway,hem-2]],"none",thread,1.2);
    if(!handsActive) {
    const wristY = 111 - stride * .4;
    add([["M",39,78],["Q",32,92,39,wristY],["L",64,wristY+3],
      ["Q",58,91,55,81],["Z"]],cloth);
    line(39,wristY-2,63,wristY+1,thread,2);
    add([["M",46,wristY+1],["L",59,wristY+2],["L",60,wristY+9],
      ["Q",53,wristY+14,47,wristY+9],["Z"]],skin,ink,.9);
    }
    if(!back)hands();
    return orient(shapes, true, facing, seat);
  }
  // A single draped upper garment: broad sleeves, loose sides, clear neckline.
  // The game rig still supplies gait, bob, camera orientation, head and hair.
  add([["M",43,72],["L",left,77],["Q",left-10,83,left-16,103],
    ["L",left-20,110],["L",left-6,118],["L",left,107],
    ["L",left-3+sway,hem],["Q",50+sway,hem+7,right+3+sway,hem],
    ["L",right,107],["L",right+6,118],["L",right+20,110],
    ["L",right+16,103],["Q",right+10,83,right,77],["L",57,72],
    ["Q",50,female ? 80 : 77,43,72],["Z"]],cloth);
  // Broad highlights evoke glazed bazin without a noisy texture at sprite scale.
  for (const side of [-1, 1]) {
    const x = 50 + side * 15 * build;
    add([["M",x,81],["Q",x-side*2,110,x+side*5+sway,hem-1],
      ["L",x+side*9+sway,hem-2],["Q",x+side*4,103,x,81],["Z"]],design.light,"none",0,.25);
    line(x+side*2,109,x+side*7+sway,hem-3,ink,.7,.18);
    const wristX = 50 + side * 34 * build;
    const wristY = 112 - stride * side * .35;
    if(!handsActive)add([["M",wristX-3,wristY],["L",wristX+3,wristY],["L",wristX+3,wristY+5],
      ["Q",wristX+2,wristY+9,wristX-1,wristY+8],["Q",wristX-5,wristY+7,wristX-3,wristY],["Z"]],skin,ink,.9);
    // A cuff aligned with each broad sleeve, with a second embroidered border.
    const inner = side < 0 ? left-6 : right+6, outer = side < 0 ? left-19 : right+19;
    line(outer,108,inner,115,thread,1.8);
    line(outer+side*.5,111,inner+side*.5,118,thread,.8,.75);
    if (!back) {
      diamond(50+side*36*build,108,3,2.5,1);
      diamond(50+side*29*build,112,2.4,2,1);
    }
  }
  add([["M",left-1+sway,hem-2],["Q",50+sway,hem+3,right+1+sway,hem-2]],"none",thread,1.1,.8);
  if (back) {
    add([["M",43,73],["Q",50,79,57,73]],"none",thread,1.3);
    diamond(50,83,3,4,1);
    return orient(shapes, profile, facing, seat);
  }
  if (design.pattern === "ivory") {
    add([["M",43,74],["L",43,91],["L",49,96],["L",49,83],
      ["L",54,83],["L",54,74]],"none",thread,1.8);
    add([["M",40,75],["L",40,95],["L",46,99]],"none",thread,1.2);
    add([["M",57,75],["L",57,95],["L",52,99]],"none",thread,1.2);
    diamond(50,105,8,10,1.7); diamond(50,105,4,5,1.1);
    diamond(50,119,3,4,1.2); line(50,77,50,90,thread,1.2);
  } else if (design.pattern === "navy") {
    for (const side of [-1,1]) {
      const x = 50 + side * 9;
      add([["M",x-side*4,75],["L",x-side*4,91],["L",x,96],
        ["L",x+side*4,91],["L",x+side*4,77]],"none",thread,1.7);
    }
    diamond(50,106,8,9,1.8); diamond(50,106,4.5,5,1);
    line(50,76,50,94,thread,1.5);
  } else if (design.pattern === "blue") {
    add([["M",43,75],["L",43,89],["L",50,96],["L",57,89],["L",57,75]],"none",thread,1.7);
    diamond(50,102,9,10,1.7); diamond(50,102,5,6,1.1);
    for (const side of [-1,1]) for (const y of [79,85,91]) diamond(50+side*11,y,1.4,2,1);
  } else if (design.pattern === "emerald") {
    for (const offset of [0,3]) add([["M",40-offset,76],["Q",40-offset,86,50,87+offset],
      ["Q",60+offset,86,60+offset,76]],"none",thread,1.5);
    for (const y of [99,114,129]) {
      add([["M",50,y-7],["Q",39,y,50,y+7],["Q",61,y,50,y-7],["Z"]],"none",thread,1.5);
      diamond(50,y,2.5,4,.9);
    }
    for (const side of [-1,1]) for (const y of [80,84]) oval(50+side*10,y,.8,.8,thread);
  } else if (design.pattern === "bordeaux") {
    add([["M",40,75],["Q",40,85,50,88],["Q",60,85,60,75]],"none",thread,1.8);
    line(50,89,50,136,thread,1.2);
    for (const [y,width] of [[94,9],[108,7],[122,5]]) {
      for (const side of [-1,1]) {
        add([["M",50,y+8],["Q",50+side*width,y+4,50+side*width,y-1]],"none",thread,1.2);
        oval(50+side*width,y,1.5,2.2,thread);
        oval(50+side*(width+2.7),y-1,1.6,1.1,thread);
        oval(50+side*width,y-3.2,1.1,1.5,thread);
      }
    }
    for (const x of [left+4, left+12, left+20, right-20, right-12, right-4])
      add([["M",x,hem-3],["Q",x+4,hem-11,x+8,hem-3]],"none",thread,1.1);
  } else {
    add([["M",41,75],["Q",50,85,59,75]],"none",thread,1.5);
    for (const y of [93,113,133]) {
      diamond(50,y,8,9,1.6); diamond(50,y,4.5,5.5,1.1);
    }
    for (const y of [103,123]) for (const side of [-1,1]) diamond(50+side*10,y,1.8,2.3,1);
  }
  hands();
  return orient(shapes, profile, facing, seat);
}


/** A profile has one narrower drape; all points mirror together on a left turn. */
function orient(shapes: BodyShape[], side: boolean, facing: number, seat: number): BodyShape[] {
  if (!side && !seat) return shapes;
  return shapes.map(shape => ({...shape, commands: shape.commands.map(command => {
    if (command[0] === "Z") return command;
    const c = [...command] as BodyCommand;
    for (let i = 1; i < c.length; i += 2) {
      const x = c[i] as number, y = c[i+1] as number;
      c[i] = side ? 50 + (x - 50) * .52 * (facing < 0 ? -1 : 1) : x;
      // Bend the drape across seated knees rather than leaving a rigid standing skirt.
      if (y > 105 && y < 153) c[i] = (c[i] as number) + facing * seat * Math.sin((y-105)/48*Math.PI) * 12;
    }
    return c;
  })}));
}

/** Matching wrap drawn above the hair, in the head's own coordinate system. */
export function boubouHeadwrap(outfit?: string, side = false, back = false, facing = 1): BodyShape[] {
  const d = boubouDesign(outfit);
  if (!d?.moussor) return [];
  const shapes: BodyShape[] = [
    {commands: [["M",19,22],["Q",20,-2,46,0],["Q",71,-8,81,19],["L",76,29],["Q",57,17,27,28],["Z"]],fill:d.cloth,stroke:"#342d2a",width:1.1,alpha:1},
    {commands: [["M",22,23],["Q",45,7,77,18]],fill:"none",stroke:d.thread,width:1.8,alpha:1},
    {commands: back ? [["M",40,4],["Q",31,17,57,26]] : [["M",37,3],["Q",52,15,72,24]],fill:"none",stroke:d.light,width:1.4,alpha:.65},
  ];
  // The wrap follows the narrower profile hairline and stays above the eye.
  if (!side) return shapes;
  return shapes.map(shape => ({...shape,commands:shape.commands.map(c => {
    if(c[0] === "Z") return c;
    const p = [...c] as BodyCommand;
    for(let i=1;i<p.length;i+=2) p[i]=50+(45+((p[i] as number)-50)*.65-50)*(facing<0?-1:1);
    return p;
  })}));
}
