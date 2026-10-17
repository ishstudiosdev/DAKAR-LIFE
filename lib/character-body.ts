import { boubouBody } from './boubou-body';
/** Shared vector anatomy, in portrait coordinates. Both renderers use this rig. */
export type BodyCommand = ["M" | "L", number, number] | ["Q", number, number, number, number] | ["Z"];
export type BodyShape = { commands: BodyCommand[]; fill: string; stroke: string; width: number; alpha: number };
export function characterBody({skin, cloth, outfit = "streetwear", back = false, side = false, stride = 0, seat = 0, facing = 1, eating = false, sip = 0, build = 1, gesture = "none", gestureAmount = 0, wavePhase = 0, action = '', actionPhase = 0}: {
  skin: string; cloth: string; outfit?: string; back?: boolean; side?: boolean; stride?: number; seat?: number; facing?: number; eating?: boolean; sip?: number; build?: number;
  /** A social gesture layered on any pose: a raised waving hand, or both hands holding a phone at the chest. */
  gesture?: "none" | "wave" | "phone"; gestureAmount?: number; wavePhase?: number;
  action?: string; actionPhase?: number;
}): BodyShape[] {
  const boubou = boubouBody({skin, cloth, outfit, back, side, stride, seat, facing, eating, sip, build, gesture, gestureAmount, wavePhase, action, actionPhase});
  if (boubou) return boubou;
  const shapes: BodyShape[] = [];
  const ink = "#342d2a", trousers = outfit === "business" ? "#30343e" : outfit === "sport" ? "#253d39" : "#42546a";
  const add = (commands: BodyCommand[], fill = "none", stroke = ink, width = 1.1, alpha = 1) => shapes.push({commands, fill, stroke, width, alpha});
  const path = (points: number[][], fill: string, stroke = ink, width = 1.1) => add(points.map((p, i) => [i ? "L" : "M", p[0], p[1]] as BodyCommand).concat([["Z"]]), fill, stroke, width);
  const line = (x: number,y: number,tx: number,ty: number,color = ink,width = 0.8,alpha = 1) => add([["M",x,y],["L",tx,ty]], "none", color,width,alpha);
  // Joined pelvis and tapered legs; knees bend during a seated interaction.
  path([[35,104],[65,104],[64,118],[50,121],[36,118]], trousers);
  for (const side of [-1,1]) {
    const x = 50 + side * 8;
    const footX = x + stride * side * 0.3 + facing * seat * 28;
    const footY = 155 + stride * side * 0.45;
    const kneeX = x + facing * seat * 26, kneeY = 132 - seat * 16;
    add([["M",x-7,108],["L",x+7,108],["L",kneeX+5,kneeY],["L",footX+4,footY],["L",footX-5,footY],["L",kneeX-5,kneeY],["Z"]],trousers);
    line(x-3,115,kneeX-2,kneeY,"#ffffff",0.9,0.16);
    line(kneeX-3,kneeY+2,kneeX+2,kneeY+4,ink,0.7,0.45);
    // Rear views show the heel, never front-facing laces or an extended toe.
    if (back) {
      add([["M",footX-5,footY-3],["L",footX+5,footY-3],["L",footX+6,footY+6],["Q",footX,footY+8,footX-6,footY+6],["Z"]],"#e9dfcb");
      line(footX-5,footY+5,footX+5,footY+5,ink,0.8);
      line(footX,footY-2,footX,footY+2,"#8c8274",1.4);
    } else {
    // Ankle, sneaker upper, toe and contrasting sole.
    add([["M",footX-5,footY-3],["L",footX+4,footY-3],["L",footX+6,footY+2],["Q",footX+12,footY+3,footX+10,footY+7],["L",footX-7,footY+7],["Q",footX-9,footY+3,footX-5,footY-3],["Z"]],"#f4ecdc");
    line(footX-6,footY+5,footX+10,footY+5,ink,0.8);
    line(footX-2,footY,footX+3,footY+1,ink,0.8);
    line(footX-2,footY+2,footX+4,footY+3,ink,0.8);
    }
  }
  const hand = (x:number,y:number,side:number) => {
    add([["M",x-3,y-3],["L",x+3,y-3],["L",x+4,y+3],["Q",x+3,y+9,x+1,y+8],["L",x-2,y+7],["Q",x-4,y+6,x-4,y+1],["L",x-6*side,y+3],["Q",x-8*side,y+2,x-4*side,y-2],["Z"]],skin,ink,0.8);
    for (const dx of [-1,1]) line(x+dx,y+3,x+dx,y+6,ink,0.55,0.55);
  };
  const g = Math.max(0, Math.min(1, gestureAmount));
  const mixTo = (from: number, to: number) => from + (to - from) * g;
  const waving = gesture === "wave" && g > 0, phone = gesture === "phone" && g > 0;
  const arm = (side:number) => {
    const shoulder = 50 + side * 16 * build;
    const raised = eating && side === 1;
    let wristX = raised ? 60 + facing * 7 : 50 + side * 24 * build + facing * seat * 10;
    // Arms counter-swing against the same-side foot rather than marching in sync.
    let wristY = raised ? 100 - sip * 42 : 114 - stride * side * 0.65;
    let elbowX = 50 + side * 26 * build, elbowY = raised ? 100 : 96 - stride * side * 0.25;
    if(action&&!eating) {
      const beat=Math.sin(actionPhase+side*.8);
      wristX=50+side*(13+beat*3);wristY=97+beat*4;elbowY=94;
      if(['type','craft','cook','shop','read'].includes(action)){wristX=50+side*(12+beat*2);wristY=100+beat*3;}
      if(['repair','paint','garden','fish'].includes(action)){wristX=50+side*(20+beat*5);wristY=91+beat*12;}
      if(['train','dance','perform','skate','surf'].includes(action)){wristX=50+side*(25+beat*8);wristY=action==='train'?71+beat*11:91+beat*13;elbowY=86+beat*5;}
      if(action==='relax'){wristX=50+side*(22+beat*3);wristY=54+beat*8;elbowY=69;}
      if(action==='photo'){wristX=50+side*10;wristY=55;elbowY=82;}
      if(action==='style'||action==='wash'){wristX=50+side*20;wristY=54+beat*8;elbowY=83;}
    }
    if (waving && side === 1 && !raised) {
      // Forearm up beside the head, the hand swinging side to side.
      wristX = mixTo(wristX, 74 + Math.sin(wavePhase) * 6);
      wristY = mixTo(wristY, 42);
      elbowX = mixTo(elbowX, 72);
      elbowY = mixTo(elbowY, 70);
    }
    if (phone) {
      // Both hands meet in front of the chest, holding the phone.
      wristX = mixTo(wristX, 50 + side * 5);
      wristY = mixTo(wristY, 94);
      elbowY = mixTo(elbowY, 98);
    }
    const longSleeve = outfit === "business" || outfit === "boubou";
    add([["M",shoulder-side*4,76],["Q",elbowX-side*4,84,elbowX-side*4,elbowY],["L",wristX-side*3,wristY],["L",wristX+side*3,wristY],["Q",elbowX+side*5,elbowY+2,elbowX+side*4,elbowY-2],["Q",elbowX+side*5,81,shoulder+side*4,74],["Z"]],longSleeve ? cloth : skin);
    if (!longSleeve) add([["M",shoulder-side*5,75],["L",shoulder+side*4,75],["Q",elbowX+side*3,79,elbowX+side*5,87],["L",elbowX-side*4,89],["L",shoulder-side*5,84],["Z"]],cloth);
    line(elbowX-side*2,elbowY,elbowX+side,elbowY+1,ink,0.65,0.3);
    if (longSleeve) line(wristX-3,wristY-3,wristX+3,wristY-3,"#fff5df",1,0.5);
    hand(wristX,wristY+2,side);
  };
  // Hands held in front of the body are drawn after the torso.
  if (!phone&&(!action||back)) { arm(-1); if ((!eating && !waving)||(back&&eating)) arm(1); }
  if(phone&&back){arm(-1);arm(1);}
  path([[44,59],[56,59],[57,73],[63,76],[50,83],[37,76],[43,73]],skin);
  const left=50-18*build, right=50+18*build;
  add([["M",43,71],["L",left,75],["Q",left-2,87,left+3,97],["L",left+2,110],["Q",50,114,right-2,110],["L",right-3,97],["Q",right+2,87,right,75],["L",57,71],["Q",50,79,43,71],["Z"]],cloth);
  // Gentle fabric shading and a separate hem, instead of an inset rectangle.
  add([["M",left+2,83],["Q",left+6,94,left+4,108],["L",left+10,110],["Q",left+8,93,left+2,83],["Z"]],"#181d23","none",0,0.12);
  line(left+4,108,right-4,108,ink,0.8,0.5);
  if (!back) {
    add([["M",43,72],["Q",50,81,57,72]],"none",ink,1.2);
    if (outfit === "business") {
      path([[43,72],[50,79],[57,72],[54,105],[46,105]],"#f4eddd");
      path([[43,72],[38,78],[44,83],[41,87],[48,101]],cloth);
      path([[57,72],[62,78],[56,83],[59,87],[52,101]],cloth);
      path([[50,80],[47,96],[50,101],[53,96]],"#68473e");
      line(left+6,98,left+12,98); line(right-12,98,right-6,98);
    }
  }
  if (outfit === "boubou") {
    add([["M",left,83],["L",right,83],["L",right+6,145],["Q",50,151,left-6,145],["Z"]],cloth);
    if (!back) { add([["M",44,77],["L",44,94],["Q",50,99,56,94],["L",56,77]],"none","#e4c889",1.5); line(50,79,50,93,"#e4c889",1.4); }
    for (const x of [left+6,right-6]) line(x,111,x,142,"#ffffff",1,0.2);
  }
  if (outfit === "sport") for (const x of [left+5,right-5]) line(x,80,x,104,"#f4ecdc",2,0.7);
  if(action&&!phone&&!back){arm(-1);arm(1);}
  else if ((eating&&!back) || (waving && !phone)) arm(1);
  if (phone&&!back) { arm(-1); arm(1); }
  return shapes;
}

export const bodyPath = (commands: BodyCommand[]) => commands.map(c => c.join(" ")).join(" ");
