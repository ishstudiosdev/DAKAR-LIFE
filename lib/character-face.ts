import type { BodyCommand, BodyShape } from "./character-body";

/** Facial features shared by the SVG portrait and the animated Pixi figure. */
export function characterFace({hair, eyeShape = "round", side = false, facing = 1, blink = false}: {
  hair: string; eyeShape?: string; side?: boolean; facing?: number; blink?: boolean;
}): BodyShape[] {
  const result: BodyShape[] = [], ink = "#392820";
  const add = (commands: BodyCommand[], fill = "none", stroke = ink, width = 1, alpha = 1) => result.push({commands,fill,stroke,width,alpha});
  const oval = (x:number,y:number,rx:number,ry:number,fill:string,alpha=1) =>
    add([["M",x-rx,y],["Q",x-rx,y-ry*1.4,x,y-ry],["Q",x+rx,y-ry*1.4,x+rx,y],["Q",x+rx,y+ry*1.4,x,y+ry],["Q",x-rx,y+ry*1.4,x-rx,y],["Z"]],fill,"none",0,alpha);
  // Author the profile looking right, then mirror every feature together.
  // Keep front/three-quarter faces identical to the character creator.
  const shift = side ? 17 : 0;
  const eyes = side ? [64] : [39,61];
  for (const x of side ? [67] : [30,70]) oval(x,46,4,2,"#b76e59",0.16);
  for (const x of eyes) {
    const wide = eyeShape === "almond" ? 7.5 : 7;
    const lift = eyeShape === "almond" ? 5.5 : 7;
    if (blink) add([["M",x-wide,36],["Q",x,39,x+wide,36]],"none",ink,1.4);
    else {
      add([["M",x-wide,36],["Q",x-1,36-lift,x+wide,35.5],["Q",x+2,42,x-wide,36],["Z"]],"#fff9ef",ink,0.9);
      oval(x+0.3,36,2.6,2.7,"#875e3c");
      oval(x+0.5,36,1.6,2,"#251d19");
      oval(x+1.2,35,0.75,0.8,"#ffffff");
      add([["M",x-wide,36],["Q",x-1,36-lift,x+wide,35.5]],"none",ink,1.3);
    }
    add([["M",x-7,28],["Q",x-1,24.5,x+6,27],["L",x+5,28.5],["Q",x-1,26.5,x-7,29],["Z"]],hair,"none",0);
  }
  add([["M",49+shift,38],["Q",49+shift,42,47+shift,44],["Q",50+shift,46.5,53+shift,44.5]],"none",ink,0.85,0.65);
  // Lip contour, small teeth area and lower-lip highlight, not a wide open grin.
  add([["M",42+shift,51],["Q",50+shift,53,58+shift,50.5],["Q",51+shift,58.5,44+shift,53],["Z"]],"#79443b",ink,0.8);
  add([["M",44+shift,51.8],["Q",50+shift,53,56+shift,51.6],["Q",51+shift,55,46+shift,53.7],["Z"]],"#fff5e9","none",0);
  add([["M",47+shift,57],["Q",50+shift,58,54+shift,56.5]],"none","#f4c3a1",0.7,0.35);
  if (side && facing < 0) {
    for (const shape of result) {
      shape.commands = shape.commands.map((c): BodyCommand => {
        if (c[0] === "M" || c[0] === "L") return [c[0], 100 - c[1], c[2]];
        if (c[0] === "Q") return ["Q", 100 - c[1], c[2], 100 - c[3], c[4]];
        return c;
      });
    }
  }
  return result;
}
