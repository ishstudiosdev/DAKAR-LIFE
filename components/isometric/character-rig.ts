import { Container, Graphics, Text } from "pixi.js";
import { characterBody } from "@/lib/character-body";
import { boubouHeadwrap } from "@/lib/boubou-body";
import { characterFace } from "@/lib/character-face";
import { characterDirection } from "@/lib/character-direction";
import type { Player } from "../game-provider";
import { project, type Point } from "@/lib/isometric-world";
import { AFRO_CURLS, BRAID_OFFSETS, LOC_OFFSETS, HAIR_RIDGES } from "@/lib/character-hair";

export type CharacterPose =
  "idle" | "walk" | "sleep" | "eat" | "wash" | "sit" | "dine";
/** Social gestures layered on top of any pose. */
export type CharacterGesture = "none" | "wave" | "phone" | "talk";

// Geometry mirrors components/avatar/avatar.tsx (viewBox 100×170) scaled by
// S and anchored at the feet, so the in-world figure is a mini version of the
// Bitmoji built during character creation. Keep the two in sync.
const S = 0.59;
const ax = (x: number) => (x - 50) * S;
const ay = (y: number) => (y - 158) * S;
const BRAIDS = BRAID_OFFSETS;
const DREADS = LOC_OFFSETS;

// A retained rig: geometry is redrawn without recreating containers or text every frame.
export class CharacterRig extends Container {
  private body = new Container();
  // Back hair, body and head are separate so the head can tilt on its own.
  private hairBack = new Graphics();
  private ink = new Graphics();
  private headInk = new Graphics();
  private shadow = new Graphics();
  private lastTime = 0;
  private seatedBlend = 0;
  private walkingBlend = 0;
  private gaitPhase = 0;
  private waveBlend = 0;
  private phoneBlend = 0;
  private talkBlend = 0;
  private wavePhase = 0;
  private caption = new Text({
    text: "",
    style: {
      fontFamily: "Arial",
      fontSize: 11,
      fontWeight: "600",
      fill: "#4f4839",
    },
  });
  constructor() {
    super();
    this.addChild(this.shadow, this.body, this.caption);
    this.body.addChild(this.hairBack, this.ink, this.headInk);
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
    // Ease into/out of locomotion; one phase drives feet, arms and body bob.
    this.walkingBlend += ((pose === "walk" ? 1 : 0) - this.walkingBlend) * Math.min(1, dt * 10);
    this.gaitPhase += dt * 10 * this.walkingBlend;
    const seated = pose === "sit" || pose === "dine",
      eating = pose === "eat" || pose === "dine";
    this.seatedBlend +=
      ((seated ? 1 : 0) - this.seatedBlend) * Math.min(1, dt * 12);
    // Gestures ease in and out; a quick wave, a slower reach for the phone.
    const sleeping = pose === "sleep";
    this.waveBlend += ((gesture === "wave" && !sleeping ? 1 : 0) - this.waveBlend) * Math.min(1, dt * 14);
    this.phoneBlend += ((gesture === "phone" && !sleeping ? 1 : 0) - this.phoneBlend) * Math.min(1, dt * 6);
    this.talkBlend += ((gesture === "talk" && !sleeping ? 1 : 0) - this.talkBlend) * Math.min(1, dt * 9);
    this.wavePhase += dt * 16 * this.waveBlend;
    const talking = this.talkBlend > Math.max(this.waveBlend, this.phoneBlend),
      waving = !talking && this.waveBlend >= this.phoneBlend;
    const gestureAmount = talking ? this.talkBlend : waving ? this.waveBlend : this.phoneBlend;
    const q = project(p, angle);
    this.position.set(q.x, q.y);
    this.zIndex = q.y + 1;
    this.caption.text = name;
    this.caption.position.set(0, -108);
    this.shadow.clear();
    for (let i = 3; i > 0; i--)
      this.shadow
        .ellipse(2, 3, 12 + i * 3, 4 + i)
        .fill({ color: "#453a2c", alpha: 0.045 });
    if (selected)
      this.shadow.ellipse(0, 2, 20, 9).stroke({ width: 2, color: "#f5ce67" });
    const { back, side, sign } = characterDirection(facing, angle);
    const skin = appearance.skinTone || "#9b5e3c",
      hair = appearance.hairColor || "#140c08",
      shirt = appearance.outfitColor || "#2d6a4f",
      outfit = appearance.outfit || "streetwear",
      accessory = appearance.accessory || "none";
    const facialHair = appearance.facialHair || "none";
    const style = appearance.hairStyle || "short",
      walk = pose === "walk",
      stride = Math.sin(this.gaitPhase) * 6 * this.walkingBlend;
    const bob = -Math.abs(Math.sin(this.gaitPhase)) * 1.4 * this.walkingBlend
      + Math.sin(time * 2) * 0.45 * (1 - this.walkingBlend);
    let g = this.ink;
    g.clear();
    this.hairBack.clear();
    this.headInk.clear();
    // Looking down at the phone: the head dips and tips forward at the neck.
    const neckY = ay(64);
    for (const layer of [this.hairBack, this.headInk]) {
      layer.pivot.set(0, neckY);
      layer.position.set(0, neckY + this.phoneBlend * 2.4);
      layer.rotation = this.phoneBlend * 0.1 * (side ? sign : 1);
    }
    this.body.position.set(0, bob);
    this.body.rotation = walk
      ? Math.sin(this.gaitPhase) * 0.018 * this.walkingBlend
      : seated
        ? -0.035 * sign
        : 0;
    if (pose === "sleep") {
      const bedAxis = project({ x: 0, y: -1 }, angle);
      this.body.rotation = Math.atan2(bedAxis.y, bedAxis.x) + Math.PI / 2;
      this.body.position.set(0, -24);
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
    const headY = ay(38),
      headRx = 28 * S,
      headRy = 24 * S;

    if (style === "afro") {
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
    const handX = ax(60 + sign * 7), handY = ay(100 - sip * 25);
    for (const shape of characterBody({skin, cloth: shirt, outfit, back, side, stride: stride / S, seat, facing: sign, eating, sip, build, gesture: gestureAmount > 0.01 ? (talking ? "talk" : waving ? "wave" : "phone") : "none", gestureAmount, wavePhase: talking ? time * 10 : this.wavePhase})) {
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

    // Head.
    g = this.headInk;
    const profileX = (x: number) => ax(sign > 0 ? x : 100 - x);
    const hairX = (x: number) => side ? profileX(45 + (x - 50) * 0.65) : ax(x);
    for (const x of side ? [profileX(39)] : [-headRx, headRx])
      g.ellipse(x, ay(40), 2.4, 4.1).fill(skin).stroke({ color: "#38251f", width: 0.7 });
    if (side) {
      // A real profile silhouette, including forehead, nose, lips and chin.
      g.moveTo(profileX(30), ay(31))
        .quadraticCurveTo(profileX(29), ay(11), profileX(51), ay(12))
        .quadraticCurveTo(profileX(70), ay(12), profileX(72), ay(32))
        .lineTo(profileX(72), ay(38))
        .quadraticCurveTo(profileX(75), ay(41), profileX(80), ay(43))
        .quadraticCurveTo(profileX(80), ay(46), profileX(72), ay(47))
        .lineTo(profileX(75), ay(51))
        .lineTo(profileX(72), ay(55))
        .quadraticCurveTo(profileX(70), ay(65), profileX(58), ay(66))
        .quadraticCurveTo(profileX(33), ay(64), profileX(30), ay(46))
        .closePath().fill(skin).stroke({ color: "#38251f", width: 0.9 });
    } else g.moveTo(ax(22), ay(31))
      .quadraticCurveTo(ax(22), ay(11), 0, ay(12))
      .quadraticCurveTo(ax(78), ay(11), ax(78), ay(31))
      .lineTo(ax(75), ay(46))
      .quadraticCurveTo(ax(68), ay(64), 0, ay(66))
      .quadraticCurveTo(ax(32), ay(64), ax(25), ay(46))
      .closePath().fill(skin).stroke({ color: "#38251f", width: 0.9 });
    if (side)
      g.ellipse(profileX(39), ay(40), 2.4, 4.1).fill(skin).stroke({ color: "#38251f", width: 0.7 });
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
        // In profile, strands hang behind the visible eye, rather than
        // framing an otherwise front-facing head on both sides.
        const strandX = side ? profileX(42 + dx * 0.35) : ax(50 + dx);
        g.roundRect(
          strandX - w / 2,
          ay(23),
          w,
          (style === "dreads" ? 44 + Math.abs(dx) / 5 : 45) * S + Math.sin(time * 2 + dx) * 0.8,
          w / 2,
        ).fill(hair).stroke({color: "#241d1a", width: 0.8 * S});
        if (style === "braids") {
          for (let i = 0; i < 8; i++)
            g.moveTo(strandX - 2 * S, ay(27 + i * 5)).lineTo(strandX + 2 * S, ay(29 + i * 5)).lineTo(strandX - 2 * S, ay(31 + i * 5))
              .stroke({color: "#ffffff", alpha: 0.22, width: 0.8 * S});
        } else {
          g.moveTo(strandX - S, ay(27)).quadraticCurveTo(strandX - 4 * S, ay(45), strandX - S, ay(63))
            .stroke({color: "#ffffff", alpha: 0.18, width: 1.5 * S});
        }
      }
    };
    if (back) {
      if (style !== "bald")
        g.ellipse(0, headY - 2, headRx, headRy * 0.85).fill(hair);
      strands();
    } else {
      if (style === "short" || style === "braids" || style === "dreads") shortHair();
      strands();
      // Profiles and their accessories share the same visible eye position.
      const eyes = side ? [ax(50 + sign * 14)] : [ax(39), ax(61)];
      for (const shape of characterFace({hair, eyeShape: appearance.eyeShape, side, facing: sign, blink: pose === "sleep" || Math.sin(time * 0.7) > 0.995})) {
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
        if (facialHair === "beard" && side)
          g.moveTo(profileX(43), ay(47)).quadraticCurveTo(profileX(48), ay(63), profileX(71), ay(55))
            .quadraticCurveTo(profileX(70), ay(69), profileX(57), ay(72))
            .quadraticCurveTo(profileX(35), ay(62), profileX(43), ay(47)).fill({ color: hair, alpha: 0.92 });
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
    if (accessory === "cap") {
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
        if (c[0] === "M") g.moveTo(ax(c[1]), ay(c[2]));
        else if (c[0] === "L") g.lineTo(ax(c[1]), ay(c[2]));
        else if (c[0] === "Q") g.quadraticCurveTo(ax(c[1]), ay(c[2]), ax(c[3]), ay(c[4]));
        else g.closePath();
      }
      if (shape.fill !== "none") g.fill({color: shape.fill, alpha: shape.alpha});
      if (shape.stroke !== "none") g.stroke({color: shape.stroke, width: shape.width * S, alpha: shape.alpha, cap: "round", join: "round"});
    }
    if (eating) {
      g.roundRect(handX - 4, handY - 7, 10, 11, 2).fill("#e8bd6a");
      g.ellipse(handX + 1, handY - 7, 5, 2).fill("#765342");
      g.ellipse(handX + 7, handY - 2, 3, 3).stroke({
        color: "#e8bd6a",
        width: 2,
      });
    }
    if (pose === "wash")
      for (let i = 0; i < 12; i++) {
        const y = -100 + ((time * 70 + i * 13) % 100);
        line(-20 + i * 3, y, -21 + i * 3, y + 7, "#8dd6de", 2);
      }
    if (pose === "wash") {
      // A soft animated privacy mosaic mirrors life-sim language while
      // keeping the activity playful and suitable for every audience.
      const tile = 7;
      for (let row = 0; row < 7; row++)
        for (let col = 0; col < 6; col++) {
          const pulse = (row + col + Math.floor(time * 4)) % 3;
          g.roundRect(-21 + col * tile, -69 + row * tile, tile + .5, tile + .5, .6)
            .fill({ color: ["#b9a88f", "#d5c5ad", "#8f806e"][pulse], alpha: .94 });
        }
    }
    if (pose === "sleep") {
      this.caption.text = "z z z";
      this.caption.position.set(4, -35 - Math.sin(time * 2) * 3);
    }
  }
}
