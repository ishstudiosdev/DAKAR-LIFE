import { Container, Graphics, Text } from "pixi.js";
import { characterBody } from "@/lib/character-body";
import { boubouHeadwrap } from "@/lib/boubou-body";
import { characterFace } from "@/lib/character-face";
import { characterDirection } from "@/lib/character-direction";
import { characterRearHead } from "@/lib/character-rear-head";
import type { Player } from "../game-provider";
import { project, type Point } from "@/lib/isometric-world";
import { AFRO_CURLS, BRAID_OFFSETS, LOC_OFFSETS, HAIR_RIDGES } from "@/lib/character-hair";
import type { ActionPose } from '@/lib/action-presentation';

export type CharacterPose =
  "idle" | "walk" | "sleep" | "eat" | "wash" | "sit" | "dine" | ActionPose;
/** Social gestures layered on top of any pose. */
export type CharacterGesture = "none" | "wave" | "phone";

// Geometry mirrors components/avatar/avatar.tsx (viewBox 100×170) scaled by
// S and anchored at the feet, so the in-world figure is a mini version of the
// Bitmoji built during character creation. Keep the two in sync.
const S = 0.59;
/** A street figure fits a roughly 30 px doorway; interiors use the full rig. */
export const CITY_CHARACTER_SCALE = 0.32;
const ax = (x: number) => (x - 50) * S;
const ay = (y: number) => (y - 158) * S;
const BRAIDS = BRAID_OFFSETS;
const DREADS = LOC_OFFSETS;

// A retained rig: geometry is redrawn without recreating containers or text every frame.
export class CharacterRig extends Container {
  private figure = new Container();
  private body = new Container();
  // Back hair, body and head are separate so the head can tilt on its own.
  private hairBack = new Graphics();
  private ink = new Graphics();
  private headInk = new Graphics();
  private actionInk = new Graphics();
  private shadow = new Graphics();
  private luxuryInk=new Graphics();
  private companionInk=new Graphics();
  private luxuryKey='';
  private lastTime = 0;
  private seatedBlend = 0;
  private walkingBlend = 0;
  private gaitPhase = 0;
  private waveBlend = 0;
  private phoneBlend = 0;
  private wavePhase = 0;
  private headKey = "";
  private bodyKey = "";
  private shadowSelected: boolean | null = null;
  private caption = new Text({
    text: "",
    style: {
      fontFamily: "Arial",
      fontSize: 11,
      fontWeight: "600",
      fill: "#4f4839",
    },
  });
  constructor(private readonly worldScale = 1) {
    super();
    this.figure.scale.set(worldScale);
    this.figure.addChild(this.shadow,this.luxuryInk,this.body,this.companionInk);
    this.addChild(this.figure, this.caption);
    this.body.sortableChildren=true;
    this.hairBack.zIndex=0;this.ink.zIndex=1;this.headInk.zIndex=2;this.actionInk.zIndex=3;
    this.body.addChild(this.hairBack, this.ink, this.headInk,this.actionInk);
    this.caption.anchor.set(0.5);
  }
  update(
    p: Point,
    angle: number,
    appearance: Partial<Player>,
    name: string,
    time: number,
    pose: CharacterPose,
    selected = false,
    facing: Point = { x: 0, y: 1 },
    gesture: CharacterGesture = "none",
  ) {
    const dt = this.lastTime
      ? Math.min(0.1, Math.max(0, time - this.lastTime))
      : 0.05;
    this.lastTime = time;
    const luxury=appearance.luxury??{},luxuryKey=(luxury.aura??'')+'|'+(luxury.companion??'');
    if(luxuryKey!==this.luxuryKey){
      this.luxuryKey=luxuryKey;this.luxuryInk.clear();this.companionInk.clear();
      if(luxury.aura){const color=luxury.aura==='aura-sabar'?'#f0c55b':'#69e4e7';this.luxuryInk.ellipse(0,1,32,12).stroke({color,width:3,alpha:.85}).ellipse(0,1,37,15).stroke({color,width:1,alpha:.4});for(const [x,y]of [[-29,-12],[31,-18],[-22,-65],[28,-84]])this.luxuryInk.poly([x,y-4,x+3,y,x,y+4,x-3,y]).fill(color);this.luxuryInk.poly([-14,-108,-11,-119,-4,-113,0,-124,4,-113,11,-119,14,-108]).fill(color);}
      if(luxury.companion){const color=luxury.companion==='companion-baobab'?'#f4d481':'#bd92e4';this.companionInk.ellipse(-13,-2,12,3).stroke({color:'#6bdcca',width:2}).ellipse(13,-2,12,3).stroke({color:'#6bdcca',width:2}).roundRect(-10,-2,20,13,6).fill(color).circle(0,3,4).fill('#204c5b').circle(0,3,2).fill('#92efe0');}
    }
    this.luxuryInk.alpha=.75+Math.sin(time*2)*.15;
    this.companionInk.position.set(42,-60+Math.sin(time*2.4)*5);
    // Ease into/out of locomotion; one phase drives feet, arms and body bob.
    this.walkingBlend += ((pose === "walk" ? 1 : 0) - this.walkingBlend) * Math.min(1, dt * 10);
    this.gaitPhase += dt * 10 * this.walkingBlend;
    const seated = pose === "sit" || pose === "dine" || pose === 'style',
      eating = pose === "eat" || pose === "dine";
    this.seatedBlend +=
      ((seated ? 1 : 0) - this.seatedBlend) * Math.min(1, dt * 12);
    // Gestures ease in and out; a quick wave, a slower reach for the phone.
    const sleeping = pose === "sleep";
    if(pose==='phone')gesture='phone';
    this.waveBlend += ((gesture === "wave" && !sleeping ? 1 : 0) - this.waveBlend) * Math.min(1, dt * 14);
    this.phoneBlend += ((gesture === "phone" && !sleeping ? 1 : 0) - this.phoneBlend) * Math.min(1, dt * 6);
    this.wavePhase += dt * 16 * this.waveBlend;
    const waving = this.waveBlend >= this.phoneBlend;
    const gestureAmount = waving ? this.waveBlend : this.phoneBlend;
    const q = project(p, angle);
    this.position.set(q.x, q.y);
    this.zIndex = q.y + 1;
    const caption = sleeping ? "z z z" : name;
    if (this.caption.text !== caption) this.caption.text = caption;
    this.caption.position.set(0, -108 * this.worldScale);
    if (this.shadowSelected !== selected) {
    this.shadowSelected = selected;
    this.shadow.clear();
    for (let i = 3; i > 0; i--)
      this.shadow
        .ellipse(2, 3, 12 + i * 3, 4 + i)
        .fill({ color: "#453a2c", alpha: 0.045 });
    if (selected)
      this.shadow.ellipse(0, 2, 20, 9).stroke({ width: 2 / this.worldScale, color: "#f5ce67" });
    }
    const {back,side,sign,rearTurn}=characterDirection(facing,angle);
    const skin = appearance.skinTone || "#9b5e3c",
      hair = appearance.hairColor || "#140c08",
      shirt = appearance.outfitColor || "#2d6a4f",
      outfit = appearance.outfit || "streetwear",
      accessory = appearance.accessory || "none";
    const facialHair = appearance.facialHair || "none";
    const style = appearance.hairStyle || "short",
      walk = pose === "walk",
      stride = Math.sin(this.gaitPhase) * 6 * this.walkingBlend+(pose==='dance'?Math.sin(time*6)*4:pose==='train'?Math.sin(time*5)*2:0);
    const bob = -Math.abs(Math.sin(this.gaitPhase)) * 1.4 * this.walkingBlend
      + Math.sin(time * 2) * 0.45 * (1 - this.walkingBlend);
    const blink = sleeping || Math.sin(time * 0.7) > 0.995;
    // Heads move with their parent; only changing features need new paths.
    // Long hair retains its original animated strand geometry.
    const headKey = [back, side, sign, rearTurn, skin, hair, style, accessory, facialHair, appearance.eyeShape, outfit, blink,
      style === 'braids' || style === 'dreads' ? time : 0].join('|');
    const redrawHead = this.headKey !== headKey;
    this.headKey = headKey;
    let g = this.ink;
    if (redrawHead) { this.hairBack.clear(); this.headInk.clear(); }
    this.actionInk.clear();this.actionInk.zIndex=back?-1:3;
    // Looking down at the phone: the head dips and tips forward at the neck.
    const neckY = ay(64);
    for (const layer of [this.hairBack, this.headInk]) {
      layer.pivot.set(0, neckY);
      layer.position.set(0, neckY + this.phoneBlend * 2.4);
      layer.rotation = this.phoneBlend * 0.1 * (side ? sign : 1);
    }
    const active=!['idle','walk','sleep','sit','dine','phone'].includes(pose);
    const action=active?pose:'';
    const beat=Math.sin(time*5);
    this.body.position.set(0, bob+(pose==='train'?Math.max(0,beat)*7:pose==='dance'?Math.abs(beat)*-5:0));
    this.body.rotation = walk
      ? Math.sin(this.gaitPhase) * 0.018 * this.walkingBlend
      : seated
        ? -0.035 * sign
        : ['dance','surf','skate'].includes(pose)?Math.sin(time*4)*.09:pose==='repair'||pose==='garden'?.08:0;
    if (pose === "sleep") {
      const bedAxis = project({ x: 0, y: -1 }, angle);
      this.body.rotation = Math.atan2(bedAxis.y, bedAxis.x) + Math.PI / 2;
      this.body.position.set(0, -24+Math.sin(time*2)*.6);
      this.zIndex = q.y + 90;
    }
    const build =
      appearance.bodyBuild === "large"
        ? 1.15
        : appearance.bodyBuild === "slim"
          ? 0.88
          : 1;
    this.body.scale.set(
      appearance.height === "tall"
        ? 1.08
        : appearance.height === "short"
          ? 0.92
          : 1,
    );
    const line = (
      x: number,
      y: number,
      tx: number,
      ty: number,
      color: string,
      w: number,
      alpha = 1,
    ) =>
      g
        .moveTo(x, y)
        .lineTo(tx, ty)
        .stroke({ color, width: w, alpha, cap: "round" });
    // Avatar landmarks in rig space.
    const headRx = 28 * S;

    if (redrawHead && style === "afro" && !back) {
      const h = this.hairBack;
      h.ellipse(0, ay(30), 32 * S, 30 * S).fill(hair);
      for (const c of AFRO_CURLS) {
        h.circle(ax(c.x), ay(c.y), c.r * S).fill(hair).stroke({color: "#241d1a", width: S});
        h.moveTo(ax(c.x - 3), ay(c.y - 2)).quadraticCurveTo(ax(c.x), ay(c.y - 6), ax(c.x + 3), ay(c.y - 2)).stroke({color: "#ffffff", alpha: 0.16, width: S});
      }
    }

    const seat = this.seatedBlend;
    this.body.position.y += 14 * seat;
    const sip = (Math.sin(time * 3.5) + 1) / 2;
    const handX = ax(60 + sign * 7), handY = ay(100 - sip * 42);
    // Idle breathing uses transforms, so settled bodies can keep their paths.
    const bodyKey = pose === 'idle' && this.walkingBlend < .001 && seat < .001 && gestureAmount < .001
      ? [skin, shirt, outfit, accessory, back, side, sign, build].join('|') : '';
    const redrawBody = !bodyKey || bodyKey !== this.bodyKey;
    this.bodyKey = bodyKey;
    if (redrawBody) {
    g.clear();
    for (const shape of characterBody({skin, cloth: shirt, outfit, back, side, stride: stride / S, seat, facing: sign, eating, sip, build, action, actionPhase:time*5, gesture: gestureAmount > 0.01 ? (waving ? "wave" : "phone") : "none", gestureAmount, wavePhase: this.wavePhase})) {
      for (const c of shape.commands) {
        if (c[0] === "M") g.moveTo(ax(c[1]), ay(c[2]));
        else if (c[0] === "L") g.lineTo(ax(c[1]), ay(c[2]));
        else if (c[0] === "Q") g.quadraticCurveTo(ax(c[1]), ay(c[2]), ax(c[3]), ay(c[4]));
        else g.closePath();
      }
      if (shape.fill !== "none") g.fill({color: shape.fill, alpha: shape.alpha});
      if (shape.stroke !== "none") g.stroke({color: shape.stroke, width: shape.width * S, alpha: shape.alpha, cap: "round", join: "round"});
    }
    if (accessory === "chain" && !back)
      g.moveTo(ax(40), ay(79)).quadraticCurveTo(0, ay(94), ax(60), ay(79))
        .stroke({color: "#e4c889", width: 1.6 * S});
    if (this.phoneBlend > 0.5 && !back) {
      // A small phone between the hands, its screen glowing.
      g.roundRect(ax(46.5), ay(87), 7 * S * 1.7, 11 * S * 1.7, 1.6).fill("#1f2326").stroke({ color: "#0d0f10", width: 0.6 });
      g.roundRect(ax(47.6), ay(85.6), 5 * S * 1.7, 8 * S * 1.7, 1).fill({ color: "#8fd8ec", alpha: 0.9 });
    }
    }

    // Head.
    g = this.headInk;
    if (redrawHead) {
    const profileX = (x:number) => ax(sign>0?x:100-x);
    const hairX = (x:number) => side?profileX(45+(x-50)*.65):ax(x);
    if (!back) {
    for (const x of side ? [profileX(39)] : [-headRx, headRx])
      g.ellipse(x, ay(40), 2.4, 4.1).fill(skin).stroke({ color: "#38251f", width: 0.7 });
    if(side){
      g.moveTo(profileX(30),ay(31))
        .quadraticCurveTo(profileX(29),ay(11),profileX(51),ay(12))
        .quadraticCurveTo(profileX(70),ay(12),profileX(72),ay(32))
        .lineTo(profileX(72),ay(38))
        .quadraticCurveTo(profileX(75),ay(41),profileX(80),ay(43))
        .quadraticCurveTo(profileX(80),ay(46),profileX(72),ay(47))
        .lineTo(profileX(75),ay(51)).lineTo(profileX(72),ay(55))
        .quadraticCurveTo(profileX(70),ay(65),profileX(58),ay(66))
        .quadraticCurveTo(profileX(33),ay(64),profileX(30),ay(46))
        .closePath().fill(skin).stroke({color:'#38251f',width:.9});
    } else g.moveTo(ax(22), ay(31))
      .quadraticCurveTo(ax(22), ay(11), 0, ay(12))
      .quadraticCurveTo(ax(78), ay(11), ax(78), ay(31))
      .lineTo(ax(75), ay(46))
      .quadraticCurveTo(ax(68), ay(64), 0, ay(66))
      .quadraticCurveTo(ax(32), ay(64), ax(25), ay(46))
      .closePath().fill(skin).stroke({ color: "#38251f", width: 0.9 });
    if(side)g.ellipse(profileX(39),ay(40),2.4,4.1).fill(skin).stroke({color:'#38251f',width:.7});
    }
    const shortHair = () => {
      g.moveTo(hairX(22), ay(33)).quadraticCurveTo(hairX(17), ay(6), hairX(43), ay(8))
        .quadraticCurveTo(hairX(66), ay(0), hairX(78), ay(20)).lineTo(hairX(78), ay(33))
        .lineTo(hairX(70), ay(22)).quadraticCurveTo(hairX(58), ay(25), hairX(50), ay(18))
        .quadraticCurveTo(hairX(37), ay(25), hairX(27), ay(22)).closePath().fill(hair)
        .stroke({color: "#241d1a", width: 1.2 * S});
      for (const dx of HAIR_RIDGES)
        g.moveTo(hairX(50 + dx), ay(12)).quadraticCurveTo(hairX(42 + dx), ay(16), hairX(46 + dx), ay(21))
          .stroke({color: "#ffffff", alpha: 0.2, width: 1.2 * S, cap: "round"});
    };
    const strands = () => {
      const list = style === "braids" ? BRAIDS : style === "dreads" ? DREADS : [];
      const w = style === "dreads" ? 8 * S : 5 * S;
      for (const dx of list) {
        const strandX=side?profileX(42+dx*.35):ax(50+dx);
        g.roundRect(
          strandX - w / 2,
          ay(23),
          w,
          (style === "dreads" ? 44 + Math.abs(dx) / 5 : 45) * S + Math.sin(time * 2 + dx) * 0.8,
          w / 2,
        ).fill(hair).stroke({color: "#241d1a", width: 0.8 * S});
        if (style === "braids") {
          for (let i = 0; i < 8; i++)
            g.moveTo(strandX-2*S, ay(27 + i * 5)).lineTo(strandX+2*S, ay(29 + i * 5)).lineTo(strandX-2*S, ay(31 + i * 5))
              .stroke({color: "#ffffff", alpha: 0.22, width: 0.8 * S});
        } else {
          g.moveTo(strandX-S, ay(27)).quadraticCurveTo(strandX-4*S, ay(45), strandX-S, ay(63))
            .stroke({color: "#ffffff", alpha: 0.18, width: 1.5 * S});
        }
      }
    };
    if (back) {
      for(const shape of characterRearHead({skin,hair,style,time,turn:rearTurn,cap:accessory==='cap'})) {
        for(const c of shape.commands) {
          if(c[0]==='M')g.moveTo(ax(c[1]),ay(c[2]));
          else if(c[0]==='L')g.lineTo(ax(c[1]),ay(c[2]));
          else if(c[0]==='Q')g.quadraticCurveTo(ax(c[1]),ay(c[2]),ax(c[3]),ay(c[4]));
          else g.closePath();
        }
        if(shape.fill!=='none')g.fill({color:shape.fill,alpha:shape.alpha});
        if(shape.stroke!=='none')g.stroke({color:shape.stroke,width:shape.width*S,alpha:shape.alpha,cap:'round',join:'round'});
      }
    } else {
      if (style === "short" || style === "braids" || style === "dreads") shortHair();
      strands();
      // Features, glasses and hair follow the same profile silhouette.
      const eyes = side ? [ax(50 + sign * 14)] : [ax(39), ax(61)];
      for (const shape of characterFace({hair, eyeShape: appearance.eyeShape, side, facing: sign, blink})) {
        for (const c of shape.commands) {
          if (c[0] === "M") g.moveTo(ax(c[1]), ay(c[2]));
          else if (c[0] === "L") g.lineTo(ax(c[1]), ay(c[2]));
          else if (c[0] === "Q") g.quadraticCurveTo(ax(c[1]), ay(c[2]), ax(c[3]), ay(c[4]));
          else g.closePath();
        }
        if (shape.fill !== "none") g.fill({color: shape.fill, alpha: shape.alpha});
        if (shape.stroke !== "none") g.stroke({color: shape.stroke, width: shape.width * S, alpha: shape.alpha, cap: "round", join: "round"});
      }
      if (facialHair !== "none") {
        const faceX = side ? ax(50 + sign * 17) : 0;
        if ((facialHair === "moustache" || facialHair === "beard") && !back)
          g.moveTo(faceX - 7 * S, ay(52)).quadraticCurveTo(faceX, ay(47), faceX + 7 * S, ay(52)).quadraticCurveTo(faceX, ay(57), faceX - 7 * S, ay(52)).fill(hair);
        if (facialHair === "goatee" && !back)
          g.moveTo(faceX - 4 * S, ay(57)).lineTo(faceX + 4 * S, ay(57)).lineTo(faceX + 2 * S, ay(68)).quadraticCurveTo(faceX, ay(71), faceX - 2 * S, ay(68)).closePath().fill(hair);
        if(facialHair==='beard'&&side)
          g.moveTo(profileX(43),ay(47)).quadraticCurveTo(profileX(48),ay(63),profileX(71),ay(55))
            .quadraticCurveTo(profileX(70),ay(69),profileX(57),ay(72))
            .quadraticCurveTo(profileX(35),ay(62),profileX(43),ay(47)).fill({color:hair,alpha:.92});
        else if (facialHair === "beard" && !back)
          g.moveTo(faceX - 20 * S, ay(47)).quadraticCurveTo(faceX - 15 * S, ay(65), faceX, ay(72)).quadraticCurveTo(faceX + 15 * S, ay(65), faceX + 20 * S, ay(47)).quadraticCurveTo(faceX + 16 * S, ay(70), faceX, ay(76)).quadraticCurveTo(faceX - 16 * S, ay(70), faceX - 20 * S, ay(47)).fill({ color: hair, alpha: 0.92 });
      }
      if (accessory === "glasses") {
        for (const x of eyes)
          g.circle(x, ay(36), 9 * S).stroke({ color: "#2a1810", width: 1.3 });
        if (!side) line(ax(48), ay(36), ax(52), ay(36), "#2a1810", 1.3);
      }
    }
    if (accessory === "earrings")
      for (const x of side ? [profileX(39)] : [ax(23), ax(77)])
        g.circle(x, ay(42), 2.4 * S).fill("#ffd34d");
    if (accessory === "cap" && !back) {
      g.moveTo(hairX(18), ay(24))
        .quadraticCurveTo(hairX(50), ay(-2), hairX(82), ay(24))
        .lineTo(hairX(82), ay(16))
        .quadraticCurveTo(hairX(50), ay(-10), hairX(18), ay(16))
        .closePath()
        .fill("#2a1810");
      if (side && !back) g.roundRect(sign > 0 ? 6 : -20, ay(22), 14, 3, 1.5).fill("#2a1810");
    }
    for (const shape of boubouHeadwrap(outfit, side, back, sign)) {
      for (const c of shape.commands) {
        if (c[0] === 'M') g.moveTo(ax(c[1]), ay(c[2]));
        else if (c[0] === 'L') g.lineTo(ax(c[1]), ay(c[2]));
        else if (c[0] === 'Q') g.quadraticCurveTo(ax(c[1]), ay(c[2]), ax(c[3]), ay(c[4]));
        else g.closePath();
      }
      if (shape.fill !== 'none') g.fill({color:shape.fill, alpha:shape.alpha});
      if (shape.stroke !== 'none') g.stroke({color:shape.stroke, width:shape.width*S, alpha:shape.alpha, cap:'round', join:'round'});
    }
    }
    g=this.actionInk;
    if (eating) {
      g.ellipse(-3,ay(107),13,5).fill('#f7e7c5').stroke({color:'#7d927d',width:1});
      g.ellipse(-3,ay(105),8,3).fill('#dd9d54');
      g.moveTo(handX,handY+3).lineTo(handX-5,handY-6).stroke({color:'#c6d9d6',width:2});
      g.ellipse(handX-5,handY-7,3,2).fill('#edc77f');
    }
    if(action&&!eating) {
      const hx=ax(70+Math.sin(time*5+.8)*5),hy=ay(91+Math.sin(time*5+.8)*12);
      if(pose==='type'){g.roundRect(-16,ay(99),32,12,2).fill('#374f67');g.roundRect(-14,ay(99)-18,28,18,2).fill('#78cad7').stroke({color:'#31465a',width:2});}
      if(pose==='craft'||pose==='shop'){g.roundRect(-13,ay(104),26,16,2).fill('#c7935e').stroke({color:'#6d5545',width:1});g.moveTo(0,ay(104)).lineTo(0,ay(104)+16).stroke({color:'#e7c58d',width:3});}
      if(pose==='cook'){g.ellipse(0,ay(104),17,6).fill('#52646c');g.roundRect(-16,ay(98),32,8,2).fill('#8faeb0');g.moveTo(hx,hy).lineTo(-2,ay(102)).stroke({color:'#c69b68',width:3});for(let i=0;i<3;i++){const y=ay(93)-((time*13+i*8)%22);g.moveTo(-8+i*7,y).quadraticCurveTo(-4+i*7,y-6,-8+i*7,y-10).stroke({color:'#e4eee2',alpha:.45,width:1});}}
      if(['repair','garden','paint'].includes(pose)){g.moveTo(hx,hy).lineTo(hx+5,hy-16).stroke({color:pose==='repair'?'#b7d0d2':'#bc9364',width:3});g.roundRect(hx+1,hy-21,9,6,1).fill(pose==='paint'?'#56c4b6':pose==='garden'?'#497c66':'#acc1ca');}
      if(pose==='read'){g.poly([-15,ay(91),0,ay(96),15,ay(91),15,ay(111),0,ay(115),-15,ay(111)]).fill('#f0dfb7').stroke({color:'#976767',width:1});g.moveTo(0,ay(96)).lineTo(0,ay(115)).stroke({color:'#b28b69',width:1});}
      if(pose==='photo'){g.roundRect(-11,ay(48),22,14,3).fill('#35495b');g.circle(0,ay(60),6).fill('#8bbfc9').stroke({color:'#e9e0bf',width:1});if(Math.sin(time*3)>.94)g.circle(10,ay(49),9).fill({color:'#fff3c9',alpha:.6});}
      if(pose==='style'){g.roundRect(13,ay(48),13,20,4).fill('#b8d8dd').stroke({color:'#dcb277',width:2});g.moveTo(19,ay(80)).lineTo(19,ay(90)).stroke({color:'#dcb277',width:3});}
      if(pose==='perform'){g.moveTo(4,ay(107)).lineTo(4,ay(64)).stroke({color:'#b2c5c8',width:2});g.ellipse(4,ay(63),5,7).fill('#354d66');for(let i=0;i<2;i++)g.circle(20+i*6,ay(64)-Math.sin(time*4+i)*7,2).fill('#efd079');}
      if(pose==='surf'||pose==='skate'){g.ellipse(0,5,pose==='surf'?35:24,6).fill(pose==='surf'?'#61d5c3':'#d6945d').stroke({color:'#f2dfae',width:2});if(pose==='skate')for(const x of [-15,15])g.circle(x,10,3).fill('#344759');}
      if(pose==='fish'){const y=ay(99)+Math.sin(time*5)*2;g.roundRect(-16,y,32,18,3).fill('#bd9563').stroke({color:'#6b6354',width:1});for(let i=0;i<4;i++)g.moveTo(-12+i*8,y+2).lineTo(-12+i*8,y+16).stroke({color:'#e3bc7f',width:1});for(const x of [-8,5]){g.ellipse(x,y,9,3).fill('#98c7d1');g.circle(x+5,y,1).fill('#344e63');}}
      if(pose==='train'){for(const x of [-19,19]){const y=ay(71+beat*11);g.moveTo(x-5,y).lineTo(x+5,y).stroke({color:'#c7d9ce',width:3});g.roundRect(x-7,y-5,4,10,1).fill('#345269');g.roundRect(x+3,y-5,4,10,1).fill('#345269');}}
    }
    if (pose === "wash")
      for (let i = 0; i < 12; i++) {
        const y = -100 + ((time * 70 + i * 13) % 100);
        line(-20 + i * 3, y, -21 + i * 3, y + 7, "#8dd6de", 2);
      }
    if (pose === "sleep") {
      this.caption.text = "z z z";
      this.caption.position.set(4, -35 - Math.sin(time * 2) * 3);
    }
  }
  /** A few solid shapes above scenery keep an occluded character readable. */
  drawSilhouette(g:Graphics) {
    g.clear();g.position.set(this.x,this.y+this.body.y*this.worldScale);
    g.scale.set(this.worldScale*this.body.scale.x);g.rotation=this.body.rotation;
    const stride=Math.sin(this.gaitPhase)*4*this.walkingBlend;
    const dim='#3d4541',edge='#a7aca4';
    g.ellipse(0,-75,15,18).fill(dim).stroke({color:edge,width:.7/this.worldScale});
    g.roundRect(-12,-55,24,31,7).fill(dim).stroke({color:edge,width:.7/this.worldScale});
    for(const side of [-1,1]) {
      g.moveTo(side*10,-49).lineTo(side*19,-26-stride*side).stroke({color:dim,width:8,cap:'round'});
      g.moveTo(side*6,-26).lineTo(side*7+stride*side,0).stroke({color:dim,width:9,cap:'round'});
    }
    g.alpha=1;
  }
}
