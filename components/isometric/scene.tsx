"use client";
import { useEffect, useRef, useState } from "react";
import { Application, Container, Graphics, Text } from "pixi.js";
import {
  footprint,
  furnitureApproach,
  DECOR,
  type FurniturePlacement,
} from "@/lib/home-layout";
import {
  CITY_W,
  CITY_H,
  DISTRICTS,
  district,
  BOULEVARDS,
  project,
  unproject,
  findPath,
  entrance,
  buildCity,
  cityPlaces,
  cityPath,
  approachRoute,
  carRapideStops,
  RIDE_SPEED,
  WALK_SPEED,
  isWater,
  isBeach,
  COAST_NORTH,
  COAST_EAST,
  walkable as canWalk,
  type Footprint,
  type NeighborhoodId,
  type Point,
  type Place,
  type RidePlan,
} from "@/lib/isometric-world";
import type { Player } from "../game-provider";
import { advanceRoadVehicle } from "@/lib/vehicle-motion";
import { drawVehicleEffects, type CarTrailPoint } from "./vehicle-effects";
import type { OnlinePlayer } from "@/lib/multiplayer";
import { CharacterRig, type CharacterPose } from "./character-rig";
import { lookFor, spawnResidents, type Resident } from "@/lib/residents";
import { engine, footstep, honk } from "@/lib/sound";
import { WOLOF_GREETINGS } from "@/lib/first-day";
import {
  coinCount,
  idleGesture,
  pickGreeting,
  WAVE_REPLY_DELAY,
  WAVE_SECONDS,
} from "@/lib/social";
import { HOME_OBJECTS, homeObject, type HomeObject } from "@/lib/home-objects";
import { SHOP_DISPLAYS } from "@/lib/furniture-shop";
import { FASHION_FIXTURES } from "@/lib/fashion-shop";
import { CAFE_FIXTURES } from "@/lib/cafe-teranga";
import { SALON_FIXTURES } from "@/lib/salon";
import { GARAGE_FIXTURES, VEHICLES, vehicle } from "@/lib/garage";
import { SANDAGA_FIXTURES } from "@/lib/sandaga-workplace";
import { YOFF_FIXTURES } from "@/lib/yoff-workplace";
import { drawCar } from "./vehicle-rig";
import { venue, type VenueKind } from "@/lib/venues";
import {
  roomFloorArt,
  wallArt,
  contactShadow,
  bedLinen,
  sofaTextiles,
  tableFinish,
  doorArt,
} from "./home-art";
import { homeTheme, SHOWROOM_THEME, type WindowView } from "@/lib/home-theme";
import { currentHour, dayPhase, lighting, worldTint } from "@/lib/daytime";
import { socialApproachPoints, sociallyClose } from "@/lib/player-social";

/** Darkens a #rrggbb colour for the shaded side of a box. */
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * f));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}
export type QuestTarget =
  | { space: "home" | "shop" | "city"; point: Point }
  /** The nearest resident not yet greeted. */
  | { space: "city"; resident: true; exclude: string[] };
type Props = {
  layout: FurniturePlacement[];
  editing: boolean;
  candidate: FurniturePlacement | null;
  placementIssue: string | null;
  onFloorPick: (p: Point) => void;
  player: Player;
  angle: number;
  zoom: number;
  inside: boolean;
  shop: boolean;
  shopKind: VenueKind;
  /** District holding the player's home building. */
  homeHood: NeighborhoodId;
  /** A trip to carry out; a new `id` starts it. */
  ride: (RidePlan & { id: number; place: Place | null }) | null;
  /** Ride progress for the HUD: walking to the pickup, waiting, aboard, done. */
  onRideStage: (stage: "walk" | "wait" | "aboard" | "done") => void;
  outsideSpawn: Point;
  shopSelection: string | null;
  onShopArrive: (id: string) => void;
  focus: number;
  destination: string | null;
  disabled: boolean;
  peers: OnlinePlayer[];
  onArrive: (p: Place) => void;
  onPosition: (p: Point) => void;
  onHomePick: (object: HomeObject) => void;
  onHomeArrive: (object: HomeObject) => void;
  onDecorPick: (item: FurniturePlacement) => void;
  onDecorArrive: (item: FurniturePlacement) => void;
  onBlocked: () => void;
  /** The player reached the front door of their home. */
  onExit: () => void;
  /** Where the first-day guide arrow points, if anywhere. */
  questTarget: QuestTarget | null;
  /** The player greeted a resident by tapping them. */
  onGreet: (name: string) => void;
  /** The player walked close enough to interact with another online player. */
  onPeerArrive: (peer: OnlinePlayer) => void;
  activeFurniture: string | null;
  pose: CharacterPose;
};
export default function IsometricScene(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    current = useRef(props);
  current.current = props;
  const [error, setError] = useState("");
  const position = useRef<Point>({ x: 5, y: 6 });
  useEffect(() => {
    if (!host.current) return;
    let disposed = false,
      ready = false;
    const app = new Application();
    const el = host.current;
    const world = new Container(),
      ground = new Container(),
      objects = new Container(),
      actors = new Container();
    objects.sortableChildren = true;
    world.addChild(ground, objects, actors);
    let angle = -1,
      interior: boolean | null = null,
      shopInterior = false,
      focus = -1,
      destination: string | null = null;
    let path: Point[] = [],
      pending: Place | null = null,
      phase = 0,
      report = 0;
    let follow = true,
      zoom = props.zoom;
    let facing: Point = { x: 0, y: 1 };
    const buildings: Container[] = [];
    // Per-frame updates for animated props (trees, flags, waves, boats);
    // rebuilt with the scene.
    const animated: ((t: number) => void)[] = [];
    let animClock = 0,
      stepClock = 0;
    // Off-screen culling: static city pieces with their drawn bounds (world
    // container space, padded), hidden whenever they leave the viewport.
    const cullables: {
      view: Container;
      minX: number;
      minY: number;
      maxX: number;
      maxY: number;
    }[] = [];
    // Pieces that manage their own visibility (e.g. the wave overlay).
    const pinned = new Set<Container>();
    const view = { minX: -1e9, minY: -1e9, maxX: 1e9, maxY: 1e9 };
    const onScreen = (x: number, y: number, pad = 0) =>
      x > view.minX - pad &&
      x < view.maxX + pad &&
      y > view.minY - pad &&
      y < view.maxY + pad;
    // Wandering residents persist across camera rotations; their rigs are
    // recreated whenever the scene rebuilds.
    let residents: (Resident & { rig: CharacterRig | null })[] = [];
    const city = buildCity(props.homeHood);
    // Open tiles per district, for resident strolls.
    const open = DISTRICTS.map((d) => {
      const tiles: Point[] = [];
      for (let x = d.bounds.x; x < d.bounds.x + d.bounds.w; x++)
        for (let y = d.bounds.y; y < d.bounds.y + d.bounds.d; y++)
          if (canWalk(city, x, y)) tiles.push({ x, y });
      return tiles;
    });
    const openTiles = open.flat();
    // The active trip: walking to the pickup, the vehicle arriving, riding,
    // then the vehicle pulling away.
    let ride: {
      id: number;
      plan: RidePlan;
      place: Place | null;
      stage: "walk" | "arrive" | "aboard" | "leave";
      car: Point;
      heading: Point;
      route: Point[];
      g: Graphics | null;
      effects: Graphics | null;
      trail: CarTrailPoint[];
      stopEngine: (() => void) | null;
      fade: number;
    } | null = null;
    let rideId = -1;
    // Social life: waves between neighbours, the idle phone, money bursts.
    let idleTime = 0,
      playerWaveUntil = -1,
      lastBalance: number | null = null;
    const lastGreeted = new Map<string, number>();
    const npcWaves = new Map<string, { start: number; end: number }>();
    // Shopkeepers are redrawn every tick so they can wave back.
    const sellers: { id: string; rig: CharacterRig; p: Point; look: Partial<Player>; name: string }[] = [];
    // Floating coins and "+N VCFA" labels, above everything else.
    const fx = new Container();
    fx.eventMode = "none";
    const bursts: {
      view: Container;
      age: number;
      coins: { g: Graphics; vx: number; vy: number }[];
    }[] = [];
    let previousEditing = false;
    const preview = new Graphics();
    preview.eventMode = "none";
    world.addChild(preview);
    world.addChild(fx);
    // Speech bubbles over greeted residents.
    const speech: { view: Container; r: Resident; age: number }[] = [];
    // First-day guide: a bouncing arrow over the target, or an arrow at the
    // screen edge pointing toward it when it is off screen.
    const questMarker = new Graphics();
    questMarker.eventMode = "none";
    fx.addChild(questMarker);
    const edgeArrow = new Graphics();
    edgeArrow.eventMode = "none";
    edgeArrow
      .circle(0, 0, 20)
      .fill({ color: "#2f3b31", alpha: 0.9 })
      .stroke({ color: "#f3ce7d", width: 2 })
      .poly([12, 0, -6, -9, -2, 0, -6, 9])
      .fill("#f3ce7d");
    edgeArrow.visible = false;
    // Time of day: every piece of the world is multiplied by the current light
    // colour, except night lights (lamps, lit windows), which fade in instead.
    // Those stay ordinary depth-sorted objects, so buildings and people in
    // front of them still hide them.
    const nightLights = new Set<Container>();
    let worldColor = "#ffffff",
      lightLevel = 0,
      lightClock = 1;
    const glowing = (view: Container) => {
      nightLights.add(view);
      view.alpha = lightLevel;
      return view;
    };
    const obstacles = () => current.current.layout.map(footprint);
    const places = () => cityPlaces(current.current.homeHood);
    let pendingHome: HomeObject | null = null;
    let pendingDecor: { item: FurniturePlacement; look: Point } | null = null;
    const decorViews: { item: FurniturePlacement; view: Container }[] = [];
    const furniture: { object: HomeObject; view: Container }[] = [];
    const shopViews: { id: string; view: Container }[] = [];
    // The home's front door and its "Sortie" tag.
    const exitViews: Container[] = [];
    let pendingExit = false;
    let pendingShop: string | null = null;
    let pendingPeer: OnlinePlayer | null = null;
    const camera = { x: 0, y: 0 },
      pan = { x: 0, y: 0 };
    const skin = () => current.current.player.skinTone;
    const poly = (g: Graphics, pts: Point[], color: string, alpha = 1) =>
      g.poly(pts.flatMap((p) => [p.x, p.y])).fill({ color, alpha });
    const furnitureLabels: { view: Container; x: number; y: number }[] = [];
    const label = (
      parent: Container,
      text: string,
      x: number,
      y: number,
      size = 12,
      color = "#534333",
    ) => {
      const t = new Text({
        text,
        style: {
          fontFamily: "Arial",
          fontSize: size,
          fill: color,
          fontWeight: "600",
          align: "center",
        },
      });
      t.anchor.set(0.5);
      t.position.set(x, y);
      parent.addChild(t);
      return t;
    };
    function floor(
      g: Graphics,
      x: number,
      y: number,
      w: number,
      d: number,
      color: string,
    ) {
      poly(
        g,
        [
          { x, y },
          { x: x + w, y },
          { x: x + w, y: y + d },
          { x, y: y + d },
        ].map((p) => project(p, angle)),
        color,
      );
    }
    function box(
      parent: Container,
      x: number,
      y: number,
      w: number,
      d: number,
      h: number,
      colors: string[],
      base = 0,
    ) {
      const g = new Graphics();
      parent.addChild(g);
      if (parent === objects)
        g.zIndex = project({ x: x + w / 2, y: y + d / 2 }, angle).y;
      return prism(g, x, y, w, d, h, colors, base);
    }
    /** Draws a shaded isometric block into an existing Graphics. */
    function prism(
      g: Graphics,
      x: number,
      y: number,
      w: number,
      d: number,
      h: number,
      colors: string[],
      base = 0,
    ) {
      const points = [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + d },
        { x, y: y + d },
      ].map((p) => project(p, angle));
      const top = points.map((p) => ({ x: p.x, y: p.y - h }));
      points.forEach((p) => (p.y -= base));
      const edges = points
        .map((p, i) => ({
          p,
          q: points[(i + 1) % 4],
          a: top[i],
          b: top[(i + 1) % 4],
        }))
        .sort((a, b) => a.p.y + a.q.y - (b.p.y + b.q.y));
      for (const edge of edges)
        poly(
          g,
          [edge.p, edge.q, edge.b, edge.a],
          edge.p.x < edge.q.x ? colors[1] : colors[2],
        );
      poly(g, top, colors[0]);
      return g;
    }
    /**
     * A vehicle centred on tile `p` (offset half a tile so cars keep to a lane
     * of the two-tile road), its long side along `heading`.
     */
    function drawVehicle(g: Graphics, kind: RidePlan["kind"], p: Point, heading: Point, vehicleId?:string) {
      if (kind !== "taxi" && kind !== "car-rapide") {
        const active=vehicle(vehicleId??current.current.player.activeVehicle);
        drawCar(g,active,active.color,{x:0,y:0},heading,angle);
        const screen=project({x:p.x+.5,y:p.y+.5},angle);
        g.position.set(screen.x,screen.y);
        g.zIndex=screen.y+4;
        return;
      }
      g.position.set(0,0);
      g.clear();
      const alongX = Math.abs(heading.x) >= Math.abs(heading.y);
      const L = kind === "car-rapide" ? 2.4 : 1.5,
        W = kind === "car-rapide" ? 1 : 0.85;
      const w = alongX ? L : W,
        d = alongX ? W : L,
        x = p.x + 0.5 - w / 2,
        y = p.y + 0.5 - d / 2;
      const inset = (f: number) =>
        alongX
          ? { x: x + L * f, y: y + 0.08, w: L * (1 - 2 * f), d: W - 0.16 }
          : { x: x + 0.08, y: y + L * f, w: W - 0.16, d: L * (1 - 2 * f) };
      for (const [fx, fy] of [
        [0.15, 0.1],
        [0.85, 0.1],
        [0.15, 0.9],
        [0.85, 0.9],
      ]) {
        const wx = alongX ? x + L * fx : x + W * fy,
          wy = alongX ? y + W * fy : y + L * fx;
        prism(g, wx - 0.12, wy - 0.12, 0.24, 0.24, 5, ["#1b1b1b", "#111", "#222"]);
      }
      const glass = ["#9fb6c2", "#3d5566", "#4a6475"];
      if (kind === "taxi") {
        // Dakar taxis: black lower body, yellow upper body and roof.
        prism(g, x, y, w, d, 9, ["#222", "#141414", "#262626"], 2);
        prism(g, x, y, w, d, 15, ["#f2c230", "#c99a14", "#dcae22"], 9);
        const c = inset(0.25);
        prism(g, c.x, c.y, c.w, c.d, 24, ["#f2c230", glass[1], glass[2]], 15);
        const s = inset(0.42);
        prism(g, s.x + 0.1, s.y + 0.1, s.w - 0.2, s.d - 0.2, 28, ["#ffffff", "#e6e6e6", "#f2f2f2"], 24);
      } else if (kind === "car-rapide") {
        // Blue and yellow, white roof, luggage on the rack.
        prism(g, x, y, w, d, 11, ["#2f6fb5", "#22528a", "#2a62a1"], 2);
        prism(g, x, y, w, d, 15, ["#f2c230", "#c99a14", "#dcae22"], 11);
        const c = inset(0.06);
        prism(g, c.x, c.y, c.w, c.d, 30, ["#f4efe2", glass[1], glass[2]], 15);
        const r = inset(0.3);
        prism(g, r.x + 0.15, r.y + 0.15, r.w - 0.3, r.d - 0.3, 35, ["#8a5a33", "#6b4426", "#7a4f2c"], 30);
      } else {
        const active = vehicle(current.current.player.activeVehicle);
        const paint = current.current.player.vehicleColors?.[active.id] ?? active.color;
        prism(g, x, y, w, d, 11, [paint, shade(paint, 0.68), shade(paint, 0.84)], 2);
        const c = inset(0.28);
        prism(g, c.x, c.y, c.w, c.d, 20, [paint, glass[1], glass[2]], 11);
      }
      g.zIndex = project({ x: p.x + 0.5, y: p.y + 0.5 }, angle).y + 4;
    }
    function tree(x: number, y: number, palm = false) {
      const c = new Container(),
        p = project({ x, y }, angle);
      c.zIndex = p.y;
      c.position.set(p.x, p.y);
      objects.addChild(c);
      const shadow = new Graphics(),
        g = new Graphics();
      c.addChild(shadow, g);
      shadow.ellipse(18, 7, 28, 9).fill({ color: "#243e28", alpha: 0.15 });
      g.moveTo(0, 0).lineTo(-3, -57).stroke({ width: 6, color: "#a07945" });
      if (palm)
        for (let i = 0; i < 7; i++) {
          const a = (i * Math.PI * 2) / 7;
          g.moveTo(-3, -57)
            .quadraticCurveTo(
              Math.cos(a) * 24,
              -82 + Math.sin(a) * 8,
              Math.cos(a) * 42,
              -46 + Math.sin(a) * 15,
            )
            .stroke({ width: 7, color: i % 2 ? "#537c46" : "#72944f" });
        }
      else
        for (const [dx, dy, r, col] of [
          [0, -63, 27, "#668b4d"],
          [-19, -53, 22, "#7fa158"],
          [18, -52, 22, "#567b45"],
          [-5, -74, 19, "#90ad62"],
        ] as const)
          g.circle(dx, dy, r).fill(col);
      // Shear from the trunk base so the crown sways and the roots stay put.
      const seed = x * 1.7 + y * 0.9,
        reach = palm ? 0.06 : 0.035;
      animated.push((t) => {
        g.skew.x = Math.sin(t * 1.3 + seed) * reach;
      });
    }
    /** Walls, stepped roof and one band of projected windows per storey. */
    function building(c: Container, r: Footprint, h: number, color: string) {
      box(c, r.x + 0.3, r.y + 0.3, r.w, r.d, 2, [
        "#bda982",
        "#bda982",
        "#bda982",
      ]);
      box(c, r.x, r.y, r.w, r.d, h, ["#f4e3bf", color, shade(color, 0.88)]);
      box(
        c,
        r.x - 0.15,
        r.y - 0.15,
        r.w + 0.3,
        r.d + 0.3,
        h + 4,
        ["#e9d6b3", "#c6ab83", "#d6bc94"],
        h,
      );
      box(
        c,
        r.x + 0.5,
        r.y + 0.5,
        r.w - 1,
        r.d - 1,
        h + 11,
        ["#e6d3b0", "#d8bf99", "#b89c76"],
        h + 4,
      );
      const storeys = Math.max(1, Math.floor((h - 18) / 42));
      // About two thirds of the windows light up after dark; the panes sit
      // just in front of their building in the depth order.
      const lit = new Graphics();
      lit.zIndex = c.zIndex + 0.5;
      objects.addChild(glowing(lit));
      for (let s = 0; s < storeys; s++) {
        const bottom = 23 + s * 42,
          top = Math.min(bottom + 35, h - 6);
        if (top - bottom < 8) continue;
        // Projected facade details stay attached to their world-space wall.
        for (let i = 1; i < r.w; i++) {
          const a = project({ x: r.x + i, y: r.y + r.d + 0.01 }, angle),
            b = project({ x: r.x + i + 0.5, y: r.y + r.d + 0.01 }, angle);
          const detail = new Graphics();
          c.addChild(detail);
          poly(
            detail,
            [
              { x: a.x, y: a.y - bottom },
              { x: b.x, y: b.y - bottom },
              { x: b.x, y: b.y - top },
              { x: a.x, y: a.y - top },
            ],
            i === 2 && s === 0 ? "#4c635a" : "#466f78",
          );
          if ((i + s * 2 + r.x) % 3 !== 0)
            poly(
              lit,
              [
                { x: a.x, y: a.y - bottom },
                { x: b.x, y: b.y - bottom },
                { x: b.x, y: b.y - top },
                { x: a.x, y: a.y - top },
              ],
              "#ffd98a",
            );
        }
      }
    }
    /** The player greets a resident: both wave, and they answer in Wolof. */
    function greet(r: Resident & { rig: CharacterRig | null }) {
      const id = "r:" + r.name;
      lastGreeted.set(id, phase);
      playerWaveUntil = phase + WAVE_SECONDS;
      npcWaves.set(id, { start: phase + WAVE_REPLY_DELAY, end: phase + WAVE_REPLY_DELAY + WAVE_SECONDS });
      facing = { x: r.position.x - position.current.x, y: r.position.y - position.current.y };
      const view = new Container();
      const text = new Text({
        text: WOLOF_GREETINGS[Math.floor(Math.random() * WOLOF_GREETINGS.length)],
        style: { fontFamily: "Arial", fontSize: 12, fontWeight: "700", fill: "#3a2d1e" },
      });
      text.anchor.set(0.5);
      const w = text.width + 18;
      view.addChild(
        new Graphics()
          .roundRect(-w / 2, -14, w, 26, 12)
          .fill("#fff8e7")
          .stroke({ color: "#d8b880", width: 1.5 })
          .poly([-5, 12, 5, 12, 0, 19])
          .fill("#fff8e7"),
        text,
      );
      fx.addChild(view);
      speech.push({ view, r, age: 0 });
      current.current.onGreet(r.name);
    }
    /** Gold coins and the amount, rising and fading from `at`. */
    function burst(amount: number, at: Point) {
      const view = new Container();
      view.position.set(at.x, at.y - 100);
      fx.addChild(view);
      const text = new Text({
        text: `+${amount.toLocaleString("fr-FR")} VCFA`,
        style: {
          fontFamily: "Arial",
          fontSize: 15,
          fontWeight: "800",
          fill: "#ffd34d",
          stroke: { color: "#5a3b12", width: 3 },
        },
      });
      text.anchor.set(0.5);
      view.addChild(text);
      const coins = [];
      for (let i = 0; i < coinCount(amount); i++) {
        const g = new Graphics()
          .circle(0, 0, 5.5)
          .fill("#f2c230")
          .stroke({ color: "#a8770e", width: 1.2 })
          .ellipse(-1.5, -1.8, 2, 1.3)
          .fill({ color: "#fff6c8", alpha: 0.85 });
        g.position.set((Math.random() - 0.5) * 16, 30);
        view.addChild(g);
        coins.push({ g, vx: (Math.random() - 0.5) * 60, vy: -90 - Math.random() * 60 });
      }
      bursts.push({ view, age: 0, coins });
    }
    function person(
      p: Point,
      look: Partial<Player>,
      name: string,
      moving: boolean,
      selected = false,
    ) {
      const rig = new CharacterRig();
      rig.tint = worldColor;
      objects.addChild(rig);
      rig.update(p, angle, look, name, phase, moving ? "walk" : "idle", selected);
      return rig;
    }
    function rebuild() {
      animated.length = 0;
      sellers.length = 0;
      cullables.length = 0;
      pinned.clear();
      for (const r of residents) r.rig = null;
      if (ride) {ride.g = null;ride.effects=null;}
      shopViews.length = 0;
      exitViews.length = 0;
      furniture.length = 0;
      furnitureLabels.length = 0;
      decorViews.length = 0;
      buildings.length = 0;
      nightLights.clear();
      // Re-light the new pieces on the very next frame (no untinted flash).
      lightClock = 1;
      for (const layer of [ground, objects, actors])
        for (const child of layer.removeChildren())
          child.destroy({ children: true });
      const g = new Graphics();
      ground.addChild(g);
      if (interior) {
        const platform = new Graphics();
        ground.addChildAt(platform, 0);
        for (let i = 4; i > 0; i--) {
          const p = project({ x: 5, y: 5 }, angle);
          platform
            .ellipse(p.x + 8, p.y + 18, 290 + i * 5, 125 + i * 4)
            .fill({ color: "#725936", alpha: 0.024 });
        }
        // Each rental has its own walls and floor; the showroom keeps its own.
        const fashionInterior = shopInterior && current.current.shopKind === "fashion";
        const cafeInterior = shopInterior && current.current.shopKind === "cafe";
        const salonInterior = shopInterior && current.current.shopKind === "salon";
        const garageInterior = shopInterior && current.current.shopKind === "garage";
        const marketInterior = shopInterior && current.current.shopKind === "market";
        const fisheryInterior = shopInterior && current.current.shopKind === "fishery";
        const theme = shopInterior
          ? SHOWROOM_THEME
          : homeTheme(current.current.player.home);
        const hd = district(current.current.homeHood);
        const windowView: WindowView = {
          sky: lighting(currentHour()).sky,
          stars: dayPhase(currentHour()) === "night",
          sea: hd.bounds.y === 0 || hd.bounds.x + hd.bounds.w === CITY_W,
          buildings: [...hd.places.map((p) => p.color), "#e6bc80", "#d9c9a8", "#c98a4b"],
          ground: hd.ground[0],
          palms: hd.trees.some(([, , palm]) => palm),
        };
        roomFloorArt(ground, angle, theme);
        // Back walls rotate with the camera; the front walls are cut away.
        const walls = [
          { x: 0, y: 0, w: 10, d: 0.15 },
          { x: 0, y: 0, w: 0.15, d: 10 },
          { x: 0, y: 9.85, w: 10, d: 0.15 },
          { x: 9.85, y: 0, w: 0.15, d: 10 },
        ];
        const back = walls
          .sort(
            (a, b) =>
              project({ x: a.x + a.w / 2, y: a.y + a.d / 2 }, angle).y -
              project({ x: b.x + b.w / 2, y: b.y + b.d / 2 }, angle).y,
          )
          .slice(0, 2);
        back.forEach((w) => {
          box(ground, w.x, w.y, w.w, w.d, 100, theme.wall);
          wallArt(ground, angle, w, theme, windowView);
        });
        const venueConfig = venue(current.current.shopKind);
        const shopObstacles = venueConfig.obstacles;
        for (const rect of shopInterior
          ? shopObstacles
          : [
              { x: 0.4, y: 0.5, w: 2, d: 3 },
              { x: 7.5, y: 0.5, w: 1.5, d: 1.7 },
              { x: 7.3, y: 2.45, w: 2.4, d: 0.8 },
              ...current.current.layout.map(footprint),
            ])
          contactShadow(ground, angle, rect);
        if (fisheryInterior) {
          // Yoff's work yard opens onto the sea: cool water, sand, a painted
          // pirogue and practical stations for safety, nets and fresh catch.
          const water = new Graphics(); ground.addChild(water);
          const waterPoints = [{ x: .2, y: .2 }, { x: 9.8, y: .2 }, { x: 9.8, y: 2.9 }, { x: .2, y: 2.9 }].flatMap((point) => { const q = project(point, angle); return [q.x, q.y]; });
          water.poly(waterPoints).fill({ color: "#4b9eaa", alpha: .86 }).stroke({ color: "#9ad4cf", width: 2 });
          for (let row = 0; row < 5; row++) {
            const wave = new Graphics(); ground.addChild(wave); animated.push((time) => {
              wave.clear(); const y = .55 + row * .45;
              for (let x = .6; x < 9.3; x += 1.3) { const a = project({ x: x + Math.sin(time * 1.2 + row) * .12, y }, angle), b = project({ x: x + .65, y }, angle); wave.moveTo(a.x, a.y).quadraticCurveTo((a.x + b.x) / 2, a.y - 3, b.x, b.y).stroke({ color: "#d6f0e9", width: 1.4, alpha: .48 }); }
            });
          }
          box(objects, 6.7, .55, 2.7, 1.65, 33, ["#8a7658", "#514738", "#6d5c47"]);
          box(objects, 6.82, .67, 2.46, 1.4, 38, ["#d2bd8d", "#826b4b", "#aa8b60"], 33);
          person({ x: 7.95, y: .48 }, { ...lookFor("Mbaye"), outfit: "workwear", outfitColor: "#2e7278" }, "Mbaye · patron de pirogue", false);

          // Safety bench with fuel can, vests and a simple weather board.
          box(objects, .55, .75, 2.7, 1.75, 24, ["#9b764d", "#5f4933", "#7d5e40"]);
          ["#d59e32", "#d2753d", "#d59e32"].forEach((color, index) => box(objects, .78 + index * .72, .98, .52, .62, 39, [color, shade(color, .62), shade(color, .8)], 24));
          box(objects, .45, .3, 2.9, .16, 66, ["#365d64", "#243e42", "#2d4e53"]);
          const boardAt = project({ x: 1.9, y: .38 }, angle), board = new Graphics(); board.zIndex = boardAt.y + 70; objects.addChild(board);
          board.circle(boardAt.x - 18, boardAt.y - 48, 7).stroke({ color: "#e5d28e", width: 2 });
          board.moveTo(boardAt.x - 2, boardAt.y - 52).quadraticCurveTo(boardAt.x + 9, boardAt.y - 60, boardAt.x + 19, boardAt.y - 51).stroke({ color: "#d7eee8", width: 2 });

          // Coiled nets and cork floats.
          box(objects, .7, 4.2, 2.8, 1.8, 12, ["#b58a56", "#6d5137", "#916d48"]);
          const nets = new Graphics(), netAt = project({ x: 2.05, y: 5.08 }, angle); nets.zIndex = netAt.y + 30; objects.addChild(nets);
          for (let radius = 12; radius <= 35; radius += 8) nets.ellipse(netAt.x, netAt.y - 23, radius, radius * .42).stroke({ color: "#d8c59a", width: 2, alpha: .9 });
          for (let index = 0; index < 7; index++) nets.circle(netAt.x - 29 + index * 10, netAt.y - 34 + (index % 2) * 4, 3.5).fill("#d7a33a");

          // Sorting table with ice boxes and a stylised silver-blue catch.
          box(objects, 6.5, 4.15, 2.8, 1.9, 30, ["#d5d3c7", "#777b75", "#aaaca4"]);
          for (let index = 0; index < 3; index++) box(objects, 6.72 + index * .82, 4.43, .68, .65, 38, ["#d9eef0", "#718f94", "#9bb9bc"], 30);
          const catchView = new Graphics(); catchView.zIndex = project({ x: 7.9, y: 5.3 }, angle).y + 44; objects.addChild(catchView);
          for (let index = 0; index < 6; index++) { const p = project({ x: 6.95 + (index % 3) * .72, y: 4.65 + Math.floor(index / 3) * .52 }, angle); catchView.ellipse(p.x, p.y - 42, 11, 4.5).fill(index % 2 ? "#6e9da4" : "#9bb9b8").stroke({ color: "#365d64", width: 1 }); }

          // Painted pirogue rocking beyond the work stations.
          const boat = new Graphics(); objects.addChild(boat); const boatPoint = project({ x: 4.9, y: 1.5 }, angle); boat.zIndex = boatPoint.y + 20;
          boat.moveTo(boatPoint.x - 70, boatPoint.y - 20).quadraticCurveTo(boatPoint.x, boatPoint.y + 5, boatPoint.x + 72, boatPoint.y - 20).lineTo(boatPoint.x + 58, boatPoint.y - 7).quadraticCurveTo(boatPoint.x, boatPoint.y + 17, boatPoint.x - 58, boatPoint.y - 7).closePath().fill("#d69d36").stroke({ color: "#6b4931", width: 2 });
          boat.moveTo(boatPoint.x - 52, boatPoint.y - 14).lineTo(boatPoint.x + 55, boatPoint.y - 14).stroke({ color: "#397f81", width: 5 });
          animated.push((time) => { boat.y = Math.sin(time * 1.5) * 3; boat.rotation = Math.sin(time * 1.1) * .012; });

          // One crew member crosses between nets and the sorting table.
          const crew = new CharacterRig(); crew.tint = worldColor; objects.addChild(crew); animated.push((time) => { const mix = (Math.sin(time * .62) + 1) / 2, from = { x: 3.9, y: 6.6 }, to = { x: 5.9, y: 6.2 }, p = { x: from.x + (to.x - from.x) * mix, y: from.y + (to.y - from.y) * mix }, forward = Math.cos(time * .62) >= 0; crew.update(p, angle, { ...lookFor("Babacar"), outfit: "workwear", outfitColor: "#397d82" }, "Babacar · équipage", time, "walk", false, forward ? { x: 2, y: -.4 } : { x: -2, y: .4 }); });

          for (const [id, text] of [["mbaye", "Mbaye · Capitaine"], ["safety", "Sécurité & météo"], ["nets", "Réparer les filets"], ["sorting", "Trier la prise"], ["exit", "Sortie →"]] as const) {
            const p = venueConfig.stops[id], q = project(p, angle), view = new Container(), selected = current.current.shopSelection === id;
            view.zIndex = 10000; objects.addChild(view); view.addChild(new Graphics().roundRect(q.x - 64, q.y - (id === "exit" ? 8 : 66), 128, 25, 9).fill({ color: selected ? "#8cc6c2" : "#eef4df", alpha: .98 }).stroke({ color: selected ? "#28595c" : "#b5c5aa", width: selected ? 2 : 1 })); label(view, text, q.x, q.y - (id === "exit" ? -4 : 54), 10); shopViews.push({ id, view });
          }
        } else if (marketInterior) {
          // Sandaga is a dense, warm market room: fabric awnings, produce,
          // stock crates, a checkout station and customers crossing the aisle.
          box(objects, 6.65, 0.55, 2.75, 1.65, 34, ["#d49a55", "#805238", "#a96b43"]);
          box(objects, 6.78, 0.68, 2.5, 1.4, 39, ["#efc77e", "#aa6941", "#c17d4a"], 34);
          person({ x: 7.95, y: 0.48 }, { ...lookFor("Fatou"), outfit: "boubou", outfitColor: "#b6533d" }, "Fatou · cheffe des étals", false);

          // Fabric stock wall with alternating wax-print colours.
          box(objects, 0.48, 0.28, 2.9, 0.16, 67, ["#704936", "#432f28", "#593a30"]);
          ["#c45f3f", "#d8a23c", "#427c72", "#835b86", "#d47f48"].forEach((color, index) => {
            box(objects, 0.68 + index * 0.5, 0.36, 0.38, 0.34, 48 + (index % 2) * 7, [color, shade(color, .64), shade(color, .82)]);
          });

          // Produce stall and striped canopy.
          box(objects, 0.7, 4.1, 2.8, 2, 24, ["#b77942", "#6d4832", "#8f5d3a"]);
          for (let index = 0; index < 6; index++)
            box(objects, 0.72 + index * .46, 4.05, .43, 2.1, 8, [index % 2 ? "#e6bd58" : "#bb5941", "#785135", "#996743"], 58);
          const produce = new Graphics(); objects.addChild(produce);
          for (let index = 0; index < 18; index++) {
            const point = project({ x: .95 + (index % 6) * .39, y: 4.48 + Math.floor(index / 6) * .48 }, angle);
            produce.circle(point.x, point.y - 30, 5.5).fill(index % 3 === 0 ? "#6c984e" : index % 3 === 1 ? "#dc9f36" : "#bc513a");
          }
          produce.zIndex = project({ x: 2.1, y: 6.1 }, angle).y + 30;

          // Checkout counter, cash drawer and brass scale.
          box(objects, 6.55, 4.25, 2.7, 1.65, 31, ["#6f8a68", "#3f5947", "#55705a"]);
          box(objects, 7.0, 4.62, .78, .62, 39, ["#343b36", "#202722", "#29312c"], 31);
          box(objects, 8.25, 4.65, .32, .32, 48, ["#d5aa45", "#8d682d", "#ae8438"], 31);
          const scale = new Graphics(), scaleAt = project({ x: 8.4, y: 4.82 }, angle);
          scale.zIndex = scaleAt.y + 54; objects.addChild(scale);
          scale.moveTo(scaleAt.x, scaleAt.y - 54).lineTo(scaleAt.x, scaleAt.y - 29).stroke({ color: "#c9993f", width: 3 });
          scale.ellipse(scaleAt.x, scaleAt.y - 56, 13, 5).stroke({ color: "#e1bd67", width: 2 });

          // Two shoppers continuously cross the open aisle. Their small loop
          // makes the workplace feel occupied without adding expensive AI.
          [
            { name: "Aminata", from: { x: 4.15, y: 6.75 }, to: { x: 5.55, y: 6.1 }, offset: 0, color: "#3f7f74" },
            { name: "Ibrahima", from: { x: 5.75, y: 7.2 }, to: { x: 4.45, y: 6.35 }, offset: Math.PI, color: "#c27a3e" },
          ].forEach((customer) => {
            const rig = new CharacterRig(); rig.tint = worldColor; objects.addChild(rig);
            animated.push((time) => {
              const mix = (Math.sin(time * .75 + customer.offset) + 1) / 2;
              const position = { x: customer.from.x + (customer.to.x - customer.from.x) * mix, y: customer.from.y + (customer.to.y - customer.from.y) * mix };
              const forward = Math.cos(time * .75 + customer.offset) >= 0;
              const facing = forward ? { x: customer.to.x - customer.from.x, y: customer.to.y - customer.from.y } : { x: customer.from.x - customer.to.x, y: customer.from.y - customer.to.y };
              rig.update(position, angle, { ...lookFor(customer.name), outfitColor: customer.color }, customer.name, time, "walk", false, facing);
            });
          });

          for (const [id, text] of [["fatou", "Fatou · Manager"], ["customer", "Conseiller la cliente"], ["checkout", "Tenir la caisse"], ["stock", "Ranger le stock"], ["exit", "Sortie →"]] as const) {
            const p = venueConfig.stops[id], q = project(p, angle), view = new Container(), selected = current.current.shopSelection === id;
            view.zIndex = 10000; objects.addChild(view);
            view.addChild(new Graphics().roundRect(q.x - 64, q.y - (id === "exit" ? 8 : 66), 128, 25, 9).fill({ color: selected ? "#e7bd5c" : "#fff0cf", alpha: .98 }).stroke({ color: selected ? "#6d4b20" : "#d4b77c", width: selected ? 2 : 1 }));
            label(view, text, q.x, q.y - (id === "exit" ? -4 : 54), 10);
            shopViews.push({ id, view });
          }
        } else if (garageInterior) {
          // Garage Mamadou: a clean sales floor beside a working service bay.
          box(objects, 6.7, 0.6, 2.7, 1.8, 34, ["#879397", "#4e5b60", "#68777c"]);
          box(objects, 6.82, 0.72, 2.46, 1.56, 39, ["#d5c7aa", "#7b6d58", "#a18f72"], 34);
          person({ x: 8, y: 0.55 }, { ...lookFor("Mamadou"), outfitColor: "#405b65" }, "Mamadou · mécanicien", false);
          // Tool wall and hydraulic lift.
          box(objects, 0.45, 0.3, 3, 0.16, 68, ["#4f5c60", "#303a3e", "#414b4f"]);
          for (let index = 0; index < 6; index++)
            box(objects, 0.75 + index * 0.4, 0.34, 0.08, 0.2, 48 + index % 3 * 5, [index % 2 ? "#d0a84f" : "#b85f4d", "#58483b", "#80634b"]);
          box(objects, 0.5, 0.6, 0.25, 2, 16, ["#d0a84f", "#8f6c31", "#b08a3e"]);
          box(objects, 2.85, 0.6, 0.25, 2, 16, ["#d0a84f", "#8f6c31", "#b08a3e"]);
          // Three low-cost showroom cars use the same isometric primitives as road traffic.
          for (const fixture of GARAGE_FIXTURES.filter((item) => item.id.startsWith("car-"))) {
            const spec = vehicle(fixture.id);
            const paint = spec.color;
            const car = new Graphics();
            objects.addChild(car);
            car.zIndex = project({ x: fixture.x + fixture.w / 2, y: fixture.y + fixture.d / 2 }, angle).y + 8;
            drawCar(car,spec,paint,{x:fixture.x+fixture.w/2,y:fixture.y+fixture.d/2},{x:1,y:0},angle);
          }
          const runner = new Graphics();
          objects.addChild(runner);
          runner.poly([{x:0.45,y:6.6},{x:9.55,y:6.6},{x:9.55,y:7.5},{x:0.45,y:7.5}].flatMap((point) => { const q = project(point, angle); return [q.x, q.y]; }))
            .fill({ color: "#516368", alpha: 0.5 }).stroke({ color: "#d1ad58", width: 2 });
          for (const [id, text] of [["mamadou", "Mamadou · Conseils"], ["car-504", "Sunu 504"], ["car-ndar", "Ndar Compact"], ["car-sahel", "Sahel X7"], ["service", "Atelier · Entretien"], ["exit", "Sortie →"]] as const) {
            const p = venueConfig.stops[id], q = project(p, angle), view = new Container();
            view.zIndex = 10000;
            objects.addChild(view);
            view.addChild(new Graphics().roundRect(q.x - 58, q.y - (id === "exit" ? 8 : 66), 116, 25, 9).fill({ color: "#fff0cf", alpha: 0.97 }));
            label(view, text, q.x, q.y - (id === "exit" ? -4 : 54), 10);
            shopViews.push({ id, view });
          }
        } else if (salonInterior) {
          // Salon Marième: two styling stations, a wash basin, product wall
          // and reception. Everything is drawn from light Pixi primitives.
          box(objects, 6.4, 0.7, 3, 1.7, 34, ["#c99373", "#74483c", "#a66752"]);
          box(objects, 6.52, 0.82, 2.76, 1.45, 39, ["#e8c59f", "#9d6650", "#bd8062"], 34);
          person({ x: 7.9, y: 0.58 }, { ...lookFor("Marième"), hairStyle: "braids", outfit: "boubou", outfitColor: "#9b594e" }, "Marième · coiffeuse", false);
          // Shampoo basin and towel shelf.
          box(objects, 0.6, 0.7, 2.5, 1.8, 31, ["#d9d3c7", "#77756f", "#aaa69d"]);
          box(objects, 1.2, 1.05, 1.35, 0.82, 38, ["#eef1ec", "#8f9690", "#cbd0ca"], 31);
          box(objects, 0.45, 0.3, 2.8, 0.18, 64, ["#785244", "#49352f", "#604338"]);
          ["#d9b264", "#b86d57", "#75968a", "#e5d5b4"].forEach((color, index) =>
            box(objects, 0.75 + index * 0.58, 0.34, 0.35, 0.28, 53 + index % 2 * 4, [color, shade(color, 0.65), shade(color, 0.82)]),
          );
          // Styling chairs, footrests and tall mirrors.
          for (const fixture of SALON_FIXTURES.filter((item) => item.id.startsWith("chair"))) {
            box(objects, fixture.x + 0.72, fixture.y + 0.7, 0.56, 0.56, 18, ["#9c724f", "#5e4434", "#7d583f"]);
            box(objects, fixture.x + 0.38, fixture.y + 0.35, 1.24, 1.05, 35, ["#526a62", "#30473f", "#40584f"], 18);
            box(objects, fixture.x + 0.48, fixture.y + 0.22, 1.04, 0.34, 61, ["#648077", "#354c44", "#4b655c"], 35);
            const mirrorAt = project({ x: fixture.x + 1, y: fixture.y - 0.08 }, angle);
            const mirror = new Graphics();
            mirror.zIndex = mirrorAt.y + 75;
            objects.addChild(mirror);
            mirror.roundRect(mirrorAt.x - 31, mirrorAt.y - 91, 62, 72, 9).fill("#a77a58");
            mirror.roundRect(mirrorAt.x - 27, mirrorAt.y - 87, 54, 64, 7).fill({ color: "#c7dcda", alpha: 0.9 });
            mirror.moveTo(mirrorAt.x - 18, mirrorAt.y - 78).lineTo(mirrorAt.x + 12, mirrorAt.y - 49).stroke({ color: "#ffffff", width: 2, alpha: 0.32 });
          }
          // A woven runner visually connects reception and the chairs.
          const rug = new Graphics();
          objects.addChild(rug);
          rug.poly([{x:3.25,y:2.7},{x:6.25,y:2.7},{x:6.25,y:7.1},{x:3.25,y:7.1}].flatMap((point) => { const q = project(point, angle); return [q.x, q.y]; }))
            .fill({ color: "#b96d54", alpha: 0.64 }).stroke({ color: "#dfbd79", width: 2 });
          for (const [id, text] of [["marieme", "Marième · Conseils"], ["chair", "Fauteuil · Se coiffer"], ["mirror", "Miroir · Aperçu"], ["exit", "Sortie →"]] as const) {
            const p = venueConfig.stops[id], q = project(p, angle), view = new Container();
            view.zIndex = 10000;
            objects.addChild(view);
            view.addChild(new Graphics().roundRect(q.x - 61, q.y - (id === "exit" ? 8 : 66), 122, 25, 9).fill({ color: "#fff0cf", alpha: 0.97 }));
            label(view, text, q.x, q.y - (id === "exit" ? -4 : 54), 10);
            shopViews.push({ id, view });
          }
        } else if (cafeInterior) {
          // Café Teranga: counter, two dining tables, woven rugs and a menu
          // board. Geometry stays low-cost and shares the venue pathfinder.
          box(objects, 6.2, 0.7, 3.2, 1.7, 34, ["#d7a166", "#7d5040", "#aa7050"]);
          box(objects, 6.3, 0.8, 3, 1.5, 39, ["#edc584", "#a66646", "#c08155"], 34);
          person({ x: 7.8, y: 0.55 }, { ...lookFor("Awa"), outfit: "boubou", outfitColor: "#c45e48" }, "Awa · café", false);
          // Shelves, jars, coffee pots and a chalk menu behind Awa.
          box(objects, 5.9, 0.25, 3.4, 0.16, 68, ["#59453a", "#342923", "#46362d"]);
          for (let i = 0; i < 5; i++)
            box(objects, 6.2 + i * 0.55, 0.32, 0.26, 0.25, 54 + (i % 2) * 5, [i % 2 ? "#d5a756" : "#8eaa72", "#745639", "#aa7f4b"]);
          box(objects, 0.55, 0.65, 2.4, 0.12, 66, ["#34483d", "#202d27", "#293a31"]);
          const menuBoard = project({ x: 1.75, y: 0.72 }, angle), menuInk = new Graphics();
          menuInk.zIndex = menuBoard.y + 70; objects.addChild(menuInk);
          for (let i = 0; i < 4; i++) menuInk.moveTo(menuBoard.x - 21, menuBoard.y - 61 + i * 9).lineTo(menuBoard.x + 20 - i * 3, menuBoard.y - 61 + i * 9).stroke({color:"#f0dfb2",width:1.5,alpha:0.8});
          // Dining tables with stools; one plate appears during a meal.
          for (const fixture of CAFE_FIXTURES.filter((f) => f.id.startsWith("table"))) {
            for (const [dx, dy] of [[-0.25,0.65],[fixture.w+0.05,0.65]] as const)
              box(objects, fixture.x + dx, fixture.y + dy, 0.42, 0.62, 18, ["#4f7c6b", "#315448", "#41685a"]);
            box(objects, fixture.x + fixture.w / 2 - 0.16, fixture.y + fixture.d / 2 - 0.16, 0.32, 0.32, 27, ["#926446", "#604230", "#79513a"]);
            const center = project({x: fixture.x + fixture.w / 2, y: fixture.y + fixture.d / 2}, angle), top = new Graphics();
            top.zIndex = center.y + 29; objects.addChild(top);
            top.ellipse(center.x, center.y - 29, 42, 19).fill("#d8a269").stroke({color:"#8c5c3e",width:2});
            top.ellipse(center.x - 7, center.y - 33, 8, 4).fill({color:"#efc884",alpha:0.75});
            const active = current.current.activeFurniture === `cafe-${fixture.id}`;
            if (active) {
              const p = project({x: fixture.x + fixture.w / 2, y: fixture.y + fixture.d / 2}, angle), meal = new Graphics();
              meal.zIndex = p.y + 31; objects.addChild(meal);
              meal.ellipse(p.x, p.y - 31, 14, 7).fill("#fff1d6");
              meal.circle(p.x - 3, p.y - 33, 5).fill("#c87543");
              meal.circle(p.x + 6, p.y - 34, 3).fill("#7d9e57");
            }
          }
          // A soft central rug gives the room the warm, lived-in Dakar feel.
          const rug = new Graphics(); objects.addChild(rug);
          const rugPoints = [{x:3.5,y:2.8},{x:6.3,y:2.8},{x:6.3,y:4.5},{x:3.5,y:4.5}].flatMap((p) => { const q=project(p,angle); return [q.x,q.y]; });
          rug.poly(rugPoints).fill({color:"#bd694b",alpha:0.72}).stroke({color:"#f0c47a",width:2});
          for (const [id, text] of [["awa","Awa · Commander"],["table-1","Table fenêtre"],["table-2","Table du salon"],["exit","Sortie →"]] as const) {
            const p = venueConfig.stops[id], q = project(p, angle), view = new Container();
            view.zIndex = 10000; objects.addChild(view);
            view.addChild(new Graphics().roundRect(q.x - 58, q.y - (id === "exit" ? 8 : 66), 116, 25, 9).fill({color:"#fff0cf",alpha:0.97}));
            label(view, text, q.x, q.y - (id === "exit" ? -4 : 54), 10);
            shopViews.push({id, view});
          }
        } else if (fashionInterior) {
          // Atelier Ndeye: a warm, compact boutique built around two racks,
          // a fitting booth and a seller counter. Every fixture has a matching
          // pathfinding footprint and approach point in lib/fashion-shop.
          box(objects, 6.5, 0.8, 2.7, 1.6, 32, ["#d9a86c", "#7d5845", "#aa7853"]);
          box(objects, 6.6, 0.9, 2.5, 1.4, 37, ["#efcf9b", "#ad7954", "#c38c61"], 32);
          person({ x: 7.8, y: 0.65 }, { ...lookFor("Ndeye"), outfit: "boubou", outfitColor: "#bd6d4c" }, "Ndeye · styliste", false);
          // Fitting booth, indigo curtains and a full-length mirror.
          box(objects, 0.5, 0.7, 0.18, 2.7, 68, ["#443f62", "#29283f", "#35334f"]);
          box(objects, 2.72, 0.7, 0.18, 2.7, 68, ["#443f62", "#29283f", "#35334f"]);
          box(objects, 0.5, 0.7, 2.4, 0.18, 72, ["#c9a75f", "#8b6939", "#aa8148"]);
          for (let x = 0.72; x < 2.72; x += 0.32)
            box(objects, x, 0.88, 0.24, 2.25, 58, [x % 0.64 < 0.3 ? "#3e4d79" : "#57648e", "#283351", "#344064"]);
          box(objects, 2.88, 1.15, 0.12, 1.75, 70, ["#efe3c9", "#8c6848", "#b38a61"]);
          box(objects, 2.91, 1.22, 0.04, 1.58, 61, ["#b9d6d2", "#748d8a", "#9ebbb7"], 70);
          // Two rails of original Senegal-inspired colour combinations.
          for (const fixture of FASHION_FIXTURES.filter((f) => f.id.startsWith("rack"))) {
            const warm = fixture.id === "rack-warm";
            for (const x of [fixture.x + 0.15, fixture.x + fixture.w - 0.25])
              box(objects, x, fixture.y, 0.1, fixture.d, 50, ["#7e6652", "#514333", "#685441"]);
            box(objects, fixture.x + 0.1, fixture.y + 0.25, fixture.w - 0.2, 0.12, 48, ["#b79a72", "#755b42", "#967653"]);
            const colors = warm ? ["#ca744a", "#dfaa54", "#b85a43", "#e2c477"] : ["#4b8f82", "#405474", "#806a96", "#77a5a0"];
            colors.forEach((color, i) =>
              box(objects, fixture.x + 0.35 + i * 0.62, fixture.y + 0.22, 0.45, 0.34, 38 - i, [color, shade(color, 0.65), shade(color, 0.82)]),
            );
          }
          for (const [id, text] of [["ndeye", "Ndeye · Conseils"], ["mirror", "Miroir · Essayer"], ["rack-warm", "Collection Dakar"], ["rack-cool", "Boubous & soirée"], ["exit", "Sortie →"]] as const) {
            const p = venueConfig.stops[id], q = project(p, angle), view = new Container();
            view.zIndex = 10000; objects.addChild(view);
            view.addChild(new Graphics().roundRect(q.x - 58, q.y - (id === "exit" ? 8 : 66), 116, 25, 9).fill({color:"#fff0cf",alpha:0.97}));
            label(view, text, q.x, q.y - (id === "exit" ? -4 : 54), 10);
            shopViews.push({id, view});
          }
        } else if (shopInterior) {
          box(objects, 3, 1, 4, 2, 33, ["#d3ac78", "#436959", "#557c65"]);
          box(
            objects,
            3.05,
            1.05,
            3.9,
            1.9,
            36,
            ["#e2c28d", "#ab885c", "#c5a16e"],
            33,
          );
          box(
            objects,
            5.8,
            1.3,
            0.65,
            0.65,
            48,
            ["#5a6255", "#394b40", "#465747"],
            36,
          );
          person(
            { x: 5, y: 0.7 },
            { ...lookFor("Moussa"), outfitColor: "#d7ae6f" },
            "Moussa · vendeur",
            false,
          );
          for (const [id, p, text] of [
            ["moussa", { x: 5, y: 2 }, "Moussa · Catalogue"],
            ["exit", venueConfig.exit, "Sortie →"],
          ] as const) {
            const q = project(p, angle),
              view = new Container();
            view.zIndex = 10000;
            objects.addChild(view);
            view.addChild(
              new Graphics()
                .roundRect(
                  q.x - 60,
                  q.y - (id === "exit" ? 8 : 68),
                  120,
                  24,
                  10,
                )
                .fill("#fff0cf"),
            );
            label(view, text, q.x, q.y - (id === "exit" ? -4 : 56), 11);
            shopViews.push({ id, view });
          }
        } else {
          // Starter furniture lives inside the room's fixed corner zones, so it
          // never blocks walking or decoration.
          // Nightstand and lamp beside the bed.
          box(objects, 2.45, 0.35, 0.5, 0.55, 17, ["#b98a5a", "#8a5f3a", "#a37446"]);
          box(objects, 2.62, 0.52, 0.16, 0.16, 26, ["#d9c9a8", "#b8a888", "#c9b998"], 17);
          box(objects, 2.52, 0.42, 0.36, 0.36, 36, ["#f4e1b0", "#e2c98f", "#ead39d"], 26);
          // Kitchen counter with a gas burner and the attaya tea set.
          box(objects, 7.3, 2.45, 2.4, 0.8, 30, ["#e2dccf", "#8a6a4a", "#a07a54"]);
          box(objects, 7.45, 2.58, 0.7, 0.55, 33, ["#3a3a3a", "#262626", "#303030"], 30);
          box(objects, 7.62, 2.7, 0.3, 0.3, 41, ["#3e7a5c", "#2c5a43", "#356a50"], 33);
          for (const [i, x] of [8.5, 8.75, 9.0].entries())
            box(objects, x, 2.75 + (i % 2) * 0.12, 0.12, 0.12, 36, ["#f3e6b0", "#d9c98a", "#e6d59d"], 30);
          // A potted plant by the shower.
          box(objects, 2.5, 9.4, 0.4, 0.4, 12, ["#b5653f", "#8a4a2c", "#a05735"]);
          {
            const p = project({ x: 2.7, y: 9.6 }, angle),
              leaves = new Graphics();
            leaves.zIndex = p.y + 1;
            objects.addChild(leaves);
            for (const [dx, dy, r, col] of [
              [0, -26, 9, "#5f8a4f"],
              [-7, -20, 7, "#7fa158"],
              [7, -21, 7, "#4f7b45"],
            ] as const)
              leaves.circle(p.x + dx, p.y + dy, r).fill(col);
          }
          // The front door: tap it, or its label, to go out.
          const doorWallVisible = back.some((w) => w.y > 9);
          exitViews.push(doorArt(objects, angle, theme, !doorWallVisible));
          {
            const q = project({ x: 5, y: 9.4 }, angle),
              tag = new Container();
            tag.zIndex = 10000;
            objects.addChild(tag);
            tag.addChild(new Graphics().roundRect(q.x - 42, q.y - 8, 84, 22, 10).fill("#fff0cf"));
            label(tag, "Sortie →", q.x, q.y + 3, 11);
            exitViews.push(tag);
          }
          box(objects, 0.4, 0.5, 2, 3, 16, ["#638e86", "#416c67", "#507b73"]);
          box(objects, 0.55, 0.65, 1.7, 0.8, 23, [
            "#fcf0d3",
            "#dcd5ba",
            "#e8dfc4",
          ]);
          box(objects, 0.4, 0.5, 2, 0.22, 44, [
            "#c69b65",
            "#a97e50",
            "#b88d5a",
          ]);
          box(
            objects,
            0.5,
            1.5,
            1.8,
            1.8,
            20,
            ["#79a999", "#517e72", "#648d7c"],
            16,
          );
          bedLinen(objects, angle);
          box(objects, 7.5, 0.5, 1.5, 1.7, 76, [
            "#eee9d6",
            "#ced9ce",
            "#e2e5d3",
          ]);
          box(
            objects,
            7.45,
            2.2,
            1.6,
            0.08,
            72,
            ["#faf1da", "#e2e7d6", "#c5cfc3"],
            8,
          );
          box(
            objects,
            8.7,
            2.28,
            0.08,
            0.08,
            60,
            ["#59665e", "#59665e", "#59665e"],
            44,
          );
          box(objects, 0.3, 7.3, 2.1, 2.1, 6, [
            "#e6ede1",
            "#a6b9b0",
            "#c5d2c5",
          ]);
          const shower = new Graphics();
          objects.addChild(shower);
          const sp = project({ x: 0.6, y: 7.6 }, angle);
          shower.zIndex = sp.y;
          shower
            .moveTo(sp.x, sp.y)
            .lineTo(sp.x, sp.y - 90)
            .lineTo(sp.x + 22, sp.y - 90)
            .stroke({ color: "#91aaa4", width: 4 });
          shower.ellipse(sp.x + 22, sp.y - 88, 10, 3).fill("#688c86");
          // Separate interactive groups use the same footprint/approach data as navigation.
          for (const object of HOME_OBJECTS) {
            const view = new Container();
            objects.addChild(view);
            const p = project(
              { x: object.x + object.w / 2, y: object.y + object.d / 2 },
              angle,
            );
            view.zIndex = 10000;
            const tag = new Graphics()
              .roundRect(p.x - 43, p.y - 115, 86, 23, 10)
              .fill({ color: "#fff3d9", alpha: 0.95 });
            view.addChild(tag);
            label(view, object.name, p.x, p.y - 104, 10);
            furnitureLabels.push({view, x: p.x, y: p.y - 104});
            furniture.push({ object, view });
          }
        }
        for (const item of shopInterior
          ? fashionInterior || cafeInterior || salonInterior || garageInterior ? [] : SHOP_DISPLAYS
          : current.current.layout) {
          const r = footprint(item),
            spec = DECOR.find((d) => d.id === item.id)!;
          const c = new Container();
          c.zIndex = project({ x: r.x + r.w / 2, y: r.y + r.d / 2 }, angle).y;
          objects.addChild(c);
          if (shopInterior) shopViews.push({ id: item.id, view: c });
          else if (item.id !== "iso-plant") decorViews.push({ item, view: c });
          if (item.id === "iso-sofa") {
            box(c, r.x + 0.1, r.y + 0.1, r.w - 0.2, r.d - 0.2, 18, [
              spec.color,
              "#a87240",
              "#c68a4e",
            ]);
            const side = item.rotation % 4;
            box(
              c,
              r.x + (side === 3 ? r.w - 0.3 : 0),
              r.y + (side === 2 ? r.d - 0.3 : 0),
              side % 2 ? 0.3 : r.w,
              side % 2 ? r.d : 0.3,
              38,
              ["#e3b16c", "#b17b44", "#c89151"],
              12,
            );
            box(
              c,
              r.x + 0.3,
              r.y + 0.3,
              r.w - 0.6,
              r.d - 0.6,
              22,
              ["#e8b572", "#c18c4b", "#d9a461"],
              18,
            );
            for (const edge of [0, 1]) {
              const cross = side % 2 === 0;
              box(
                c,
                r.x + (cross ? edge * (r.w - 0.22) : 0.12),
                r.y + (cross ? 0.12 : edge * (r.d - 0.22)),
                cross ? 0.22 : r.w - 0.24,
                cross ? r.d - 0.24 : 0.22,
                31,
                ["#dfab6d", "#ba824b", "#ca9154"],
                18,
              );
            }
            sofaTextiles(c, angle, item);
          } else if (item.id === "iso-table") {
            for (const dx of [0.2, r.w - 0.4])
              for (const dy of [0.2, r.d - 0.4])
                box(c, r.x + dx, r.y + dy, 0.16, 0.16, 26, [
                  "#ad8050",
                  "#805936",
                  "#9c7145",
                ]);
            box(
              c,
              r.x + 0.08,
              r.y + 0.08,
              r.w - 0.16,
              r.d - 0.16,
              31,
              ["#d1a873", "#986d43", "#b98954"],
              26,
            );
            tableFinish(c, angle, item);
            if (current.current.activeFurniture === item.id) {
              const meal = new Graphics(),
                p = project({ x: r.x + r.w / 2, y: r.y + r.d / 2 }, angle);
              c.addChild(meal);
              meal.ellipse(p.x, p.y - 32, 14, 7).fill("#fff3df");
              meal.ellipse(p.x, p.y - 33, 10, 4).fill("#df9750");
              meal.circle(p.x - 4, p.y - 34, 3).fill("#7ca24b");
              meal.circle(p.x + 4, p.y - 34, 3).fill("#b85938");
            }
          } else {
            const p = project({ x: r.x + 0.5, y: r.y + 0.5 }, angle);
            const g = new Graphics();
            c.addChild(g);
            if (item.id === "iso-plant") {
              g.poly([
                p.x - 10,
                p.y - 17,
                p.x + 10,
                p.y - 17,
                p.x + 7,
                p.y,
                p.x - 7,
                p.y,
              ]).fill("#c78d68");
              g.moveTo(p.x, p.y - 15)
                .lineTo(p.x, p.y - 55)
                .stroke({ color: "#658344", width: 3 });
              for (let i = 0; i < 5; i++)
                g.ellipse(
                  p.x + Math.cos(i * 2) * 10,
                  p.y - 42 + i * 3,
                  13,
                  5,
                ).fill(i % 2 ? "#6b965c" : "#8caf67");
            } else {
              const lit =
                shopInterior ||
                current.current.player.homeLights?.[item.id] === true;
              if (lit) {
                const glow = new Graphics();
                for (let i = 5; i > 0; i--)
                  glow
                    .ellipse(p.x, p.y, 22 + i * 13, 10 + i * 6)
                    .fill({ color: "#ffd875", alpha: 0.055 });
                ground.addChild(glow);
                g.circle(p.x, p.y - 47, 27).fill({
                  color: "#ffdd83",
                  alpha: 0.12,
                });
              }
              g.ellipse(p.x, p.y, 12, 5).fill("#7e6141");
              g.moveTo(p.x, p.y)
                .lineTo(p.x, p.y - 50)
                .stroke({ color: "#876c4b", width: 3 });
              g.poly([
                p.x - 10,
                p.y - 62,
                p.x + 10,
                p.y - 62,
                p.x + 18,
                p.y - 37,
                p.x - 18,
                p.y - 37,
              ]).fill(lit ? "#ffe4a0" : "#b9a17b");
              g.ellipse(p.x, p.y - 37, 18, 5).fill(lit ? "#fff3cd" : "#d4bd95");
              for (let i = 0; i < 6; i++) {
                const y = p.y - 59 + i * 4;
                const width = 11 + i * 1.1;
                g.moveTo(p.x - width, y)
                  .lineTo(p.x + width, y)
                  .stroke({ color: "#8f714b", width: 1, alpha: 0.32 });
              }
            }
          }
          if (shopInterior) {
            const q = project({ x: r.x + r.w / 2, y: r.y + r.d }, angle),
              tag = new Container();
            tag.zIndex = 10000;
            objects.addChild(tag);
            tag.addChild(
              new Graphics()
                .roundRect(q.x - 60, q.y + 5, 120, 29, 8)
                .fill({ color: "#fcf0d4", alpha: 0.96 }),
            );
            label(tag, spec.name, q.x, q.y + 14, 10);
            label(
              tag,
              current.current.player.inventory.includes(item.id)
                ? "Dans tes affaires"
                : spec.price.toLocaleString("fr-FR") + " VCFA",
              q.x,
              q.y + 26,
              9,
              "#90602e",
            );
            shopViews.push({ id: item.id, view: tag });
          }
        }
        const roomTop = [
          { x: 0, y: 0 },
          { x: 10, y: 0 },
          { x: 10, y: 10 },
          { x: 0, y: 10 },
        ]
          .map((p) => project(p, angle))
          .sort((a, b) => a.y - b.y)[0];
        label(
          ground,
          shopInterior
            ? venueConfig.area.toUpperCase()
            : `CHEZ TOI · ${current.current.player.home.toUpperCase()}`,
          roomTop.x,
          roomTop.y - 115,
          16,
        );
      } else {
        // The whole city is one map: each tile takes its district's palette,
        // with boulevards along the seams joining the districts' streets.
        const within = (r: Footprint, x: number, y: number) =>
          x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.d;
        const waterTiles: Point[] = [];
        const districtOf = (x: number, y: number) =>
          DISTRICTS.find((d) => within(d.bounds, x, y))!;
        // Ground tiles go into 12×12 chunks so off-screen ones can be skipped.
        const CHUNK = 12,
          chunks = new Map<number, Graphics>();
        const chunkAt = (x: number, y: number) => {
          const key = Math.floor(x / CHUNK) + Math.floor(y / CHUNK) * 100;
          let chunk = chunks.get(key);
          if (!chunk) {
            chunk = new Graphics();
            ground.addChild(chunk);
            chunks.set(key, chunk);
          }
          return chunk;
        };
        for (let x = 0; x < CITY_W; x++)
          for (let y = 0; y < CITY_H; y++) {
            const d = districtOf(x, y);
            const water = isWater(x, y);
            const road = !water && !!city.road[y * CITY_W + x];
            const boulevard = road && BOULEVARDS.some((r) => within(r, x, y));
            // Later zones are drawn on top of earlier ones (e.g. park paths).
            const zone = [...d.zones].reverse().find((z) => within(z, x, y));
            const alt = (x + y) % 3 === 0 ? 1 : 0;
            floor(
              chunkAt(x, y),
              x,
              y,
              1,
              1,
              water
                ? (x + y) % 2
                  ? "#5fa8c4"
                  : "#69b1cb"
                : boulevard
                  ? "#6d716e"
                  : road
                    ? d.road
                    : isBeach(x, y)
                      ? ["#f2e3bd", "#efddb2"][alt]
                      : zone
                        ? zone.colors[alt]
                        : d.ground[alt],
            );
            if (road && (x + y) % 3 === 0)
              floor(chunkAt(x, y), x + 0.45, y + 0.45, 0.12, 0.3, "#e6d7b5");
            if (water) waterTiles.push({ x, y });
          }
        // Open sea beyond the north and east edges of the map, so the
        // Atlantic runs on to the horizon instead of stopping at the border.
        const SEA_MARGIN = 14;
        for (let x = -SEA_MARGIN; x < CITY_W + SEA_MARGIN; x++)
          for (let y = -SEA_MARGIN; y < CITY_H + SEA_MARGIN; y++) {
            if (x >= 0 && y >= 0 && x < CITY_W && y < CITY_H) continue;
            if (!(y < COAST_NORTH || x >= COAST_EAST)) continue;
            floor(chunkAt(x, y), x, y, 1, 1, (x + y) % 2 ? "#5fa8c4" : "#69b1cb");
            waterTiles.push({ x, y });
          }
        if (waterTiles.length) {
          // Foam drifts across the water and a swash line washes up the beach.
          const waves = new Graphics();
          ground.addChild(waves);
          pinned.add(waves);
          // Only the visible stretch of sea is redrawn each frame.
          const seen = (p: Point) => {
            const q = project(p, angle);
            return onScreen(q.x, q.y, 64);
          };
          const foam = waterTiles.filter((p) => (p.x * 7 + p.y * 3) % 5 === 0);
          const shore: { x: number; y: number; dx: number; dy: number }[] = [];
          for (const p of waterTiles)
            for (const [dx, dy] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              const nx = p.x + dx,
                ny = p.y + dy;
              if (
                nx >= 0 &&
                ny >= 0 &&
                nx < CITY_W &&
                ny < CITY_H &&
                !isWater(nx, ny)
              )
                shore.push({ ...p, dx, dy });
            }
          const quad = (r: Footprint, color: string, alpha: number) =>
            poly(
              waves,
              [
                { x: r.x, y: r.y },
                { x: r.x + r.w, y: r.y },
                { x: r.x + r.w, y: r.y + r.d },
                { x: r.x, y: r.y + r.d },
              ].map((p) => project(p, angle)),
              color,
              alpha,
            );
          animated.push((t) => {
            waves.clear();
            for (const p of foam) {
              if (!seen(p)) continue;
              const drift = Math.sin(t * 1.4 + p.x * 0.8 + p.y * 0.5) * 0.22;
              quad(
                { x: p.x + 0.2 + drift, y: p.y + 0.45, w: 0.55, d: 0.08 },
                "#d8eef2",
                0.6 + Math.sin(t * 2 + p.x) * 0.3,
              );
            }
            for (const e of shore) {
              if (!seen(e)) continue;
              const reach =
                0.15 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.9 + (e.x + e.y) * 0.35));
              // The strip straddles the waterline: part on water, part on sand.
              const r =
                e.dx === 1
                  ? { x: e.x + 1 - reach, y: e.y, w: reach * 1.6, d: 1 }
                  : e.dx === -1
                    ? { x: e.x - reach * 0.6, y: e.y, w: reach * 1.6, d: 1 }
                    : e.dy === 1
                      ? { x: e.x, y: e.y + 1 - reach, w: 1, d: reach * 1.6 }
                      : { x: e.x, y: e.y - reach * 0.6, w: 1, d: reach * 1.6 };
              quad(r, "#f4fbfb", 0.55);
            }
          });
        }
        for (const prop of DISTRICTS.flatMap((d) => d.props)) {
          const { x, y, w, d } = prop;
          const color = prop.color ?? "#d0c8a7";
          if (prop.kind === "fountain") {
            box(ground, x, y, w, d, 8, ["#d0c8a7", "#aaa68e", "#b9b299"]);
            box(ground, x + 0.3, y + 0.3, w - 0.6, d - 0.6, 10, [
              "#72bcb8",
              "#5c9694",
              "#679f9a",
            ]);
            box(objects, x + w / 2 - 0.8, y + d / 2 - 0.8, 1.6, 1.6, 27, [
              "#d8d5bb",
              "#bab69b",
              "#cdc6aa",
            ]);
          } else if (prop.kind === "bench")
            box(objects, x, y, w, d, 11, ["#bc8550", "#855938", "#a67447"]);
          else if (prop.kind === "stall") {
            box(objects, x + 0.15, y + 0.15, 0.7, 0.7, 18, [
              "#c9a26e",
              "#8f6a42",
              "#a97f52",
            ]);
            box(
              objects,
              x - 0.05,
              y - 0.05,
              1.1,
              1.1,
              36,
              [color, shade(color, 0.75), shade(color, 0.88)],
              30,
            );
            // A pennant on a pole above the awning, fluttering in the breeze.
            const top = project({ x: x + 0.5, y: y + 0.5 }, angle),
              flag = new Graphics(),
              seed = x * 0.9 + y * 1.3,
              cloth = (x + y) % 2 ? "#fff2d0" : "#2d8a6e";
            flag.zIndex = top.y + 0.5;
            objects.addChild(flag);
            animated.push((t) => {
              if (!flag.visible) return;
              const px = top.x,
                py = top.y - 36;
              const a = Math.sin(t * 6 + seed) * 2.5,
                b = Math.sin(t * 6 + seed - 1.2) * 3.5;
              flag
                .clear()
                .moveTo(px, py)
                .lineTo(px, py - 19)
                .stroke({ width: 1.5, color: "#6b4a2e" });
              flag
                .poly([
                  px, py - 19,
                  px + 7, py - 17 + a,
                  px + 14 + b * 0.3, py - 15 + b,
                  px + 7, py - 12 + a,
                  px, py - 11,
                ])
                .fill(cloth);
            });
          } else if (prop.kind === "boat") {
            // Hull and trim share a container so they bob together.
            const c = new Container(),
              seed = x + y * 0.7;
            c.zIndex = project({ x: x + w / 2, y: y + d / 2 }, angle).y;
            objects.addChild(c);
            animated.push((t) => {
              c.y = Math.sin(t * 1.6 + seed) * 2.5;
              c.x = Math.sin(t * 0.8 + seed) * 0.8;
            });
            box(c, x + 0.1, y, w - 0.2, d, 12, [
              "#6b4a2e",
              color,
              shade(color, 0.8),
            ]);
            box(
              c,
              x + 0.05,
              y - 0.1,
              w - 0.1,
              0.3,
              18,
              ["#f4e3bf", "#e8a72f", "#cf8d23"],
              12,
            );
          } else if (prop.kind === "statue") {
            box(objects, x, y, w, d, 14, ["#e2dccb", "#bdb6a3", "#cfc8b4"]);
            box(
              objects,
              x + w / 2 - 0.3,
              y + d / 2 - 0.3,
              0.6,
              0.6,
              14 + (prop.h ?? 50),
              ["#c9a45a", "#8c6c33", "#a8833f"],
              14,
            );
          } else if (prop.kind === "parasol") {
            const c = new Container(),
              p = project({ x: x + 0.5, y: y + 0.5 }, angle),
              pg = new Graphics();
            c.zIndex = p.y;
            objects.addChild(c);
            c.addChild(pg);
            pg.ellipse(p.x, p.y + 4, 22, 8).fill({
              color: "#243e28",
              alpha: 0.12,
            });
            pg.moveTo(p.x, p.y).lineTo(p.x, p.y - 40).stroke({
              width: 3,
              color: "#8b6a44",
            });
            pg.ellipse(p.x, p.y - 40, 26, 10).fill(color);
            pg.ellipse(p.x, p.y - 42, 12, 4).fill({
              color: "#ffffff",
              alpha: 0.35,
            });
          } else if (prop.kind === "tower") {
            const c = new Container();
            c.zIndex = project({ x: x + w / 2, y: y + d / 2 }, angle).y + 25;
            objects.addChild(c);
            buildings.push(c);
            building(c, prop, prop.h ?? 110, color);
          }
        }
        for (const place of places()) {
          const c = new Container(),
            p = project(
              { x: place.x + place.w / 2, y: place.y + place.d / 2 },
              angle,
            );
          const h = place.h ?? 76;
          c.zIndex = p.y + 25;
          objects.addChild(c);
          buildings.push(c);
          building(c, place, h, place.color);
          if (place.kind !== "home" && place.kind !== "landmark")
            box(
              c,
              place.x,
              place.y + place.d,
              place.w,
              1,
              48,
              [
                place.kind === "food" ? "#d47953" : "#4e8a74",
                "#ebc590",
                "#bc815a",
              ],
              44,
            );
          label(c, place.name, p.x, p.y - h - 35, 13);
          c.eventMode = "static";
          c.cursor = "pointer";
          c.on("pointertap", () => goTo(place));
          if (place.seller) {
            const e = entrance(place);
            const sellerLook = { ...lookFor(place.seller), outfitColor: place.color },
              sellerSpot = { x: e.x + 1, y: e.y };
            const npc = person(
              sellerSpot,
              // Shopkeepers wear their shop colour; the rest of the look is stable per name.
              sellerLook,
              place.seller + " · vendeur",
              false,
            );
            sellers.push({
              id: "s:" + place.id,
              rig: npc,
              p: sellerSpot,
              look: sellerLook,
              name: place.seller + " · vendeur",
            });
            npc.eventMode = "static";
            npc.cursor = "pointer";
            npc.on("pointertap", () => goTo(place));
          }
        }
        for (const d of DISTRICTS) {
          for (const [x, y, palm] of d.trees) tree(x, y, palm);
          for (const [name, x, y] of d.labels) {
            const p = project({ x, y }, angle);
            label(ground, name, p.x, p.y - 8, 12, "#706047");
          }
          // District name painted on the street by its main crossroads.
          const c = project({ x: d.spawn.x + 3, y: d.spawn.y + 3 }, angle);
          label(ground, d.name.toUpperCase(), c.x, c.y, 20, "#5d503c").alpha = 0.55;
        }
        for (const stop of carRapideStops()) {
          // Blue-and-yellow car rapide stop sign on the curb.
          const p = project({ x: stop.point.x + 0.8, y: stop.point.y - 0.2 }, angle),
            sign = new Container(),
            sg = new Graphics();
          sign.zIndex = p.y;
          objects.addChild(sign);
          sign.addChild(sg);
          sg.moveTo(p.x, p.y).lineTo(p.x, p.y - 42).stroke({ width: 3, color: "#5a5f5c" });
          sg.roundRect(p.x - 24, p.y - 60, 48, 20, 4).fill("#2f6fb5");
          sg.rect(p.x - 24, p.y - 44, 48, 4).fill("#f2c230");
          label(sign, "CAR RAPIDE", p.x, p.y - 51, 8, "#ffffff");
        }
        // Street lamps along the curbs; their light lives on the glow layer.
        for (let x = 2; x < CITY_W - 2; x++)
          for (let y = 2; y < CITY_H - 2; y++) {
            if ((x * 7 + y * 13) % 29 !== 0) continue;
            if (!canWalk(city, x, y) || city.road[y * CITY_W + x] || isBeach(x, y)) continue;
            const curb = [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ].some(([dx, dy]) => city.road[(y + dy) * CITY_W + x + dx]);
            if (!curb) continue;
            const p = project({ x: x + 0.5, y: y + 0.5 }, angle),
              post = new Graphics(),
              halo = new Graphics();
            post.zIndex = p.y;
            objects.addChild(post);
            post
              .ellipse(p.x + 3, p.y + 2, 6, 2.5)
              .fill({ color: "#3a3226", alpha: 0.2 })
              .moveTo(p.x, p.y)
              .lineTo(p.x, p.y - 48)
              .stroke({ width: 2.5, color: "#4a4f4c" })
              .moveTo(p.x, p.y - 48)
              .lineTo(p.x + 7, p.y - 50)
              .stroke({ width: 2, color: "#4a4f4c" });
            post.roundRect(p.x + 4, p.y - 52, 8, 4, 2).fill("#f2e6b0");
            // A pool of light on the pavement (under passers-by) and the bulb.
            const pool = new Graphics();
            pool.zIndex = p.y - 30;
            objects.addChild(glowing(pool));
            pool.ellipse(p.x + 6, p.y + 2, 36, 15).fill({ color: "#ffd27a", alpha: 0.35 });
            halo.zIndex = p.y + 0.5;
            objects.addChild(glowing(halo));
            halo.circle(p.x + 8, p.y - 48, 16).fill({ color: "#ffe2a0", alpha: 0.25 });
            halo.circle(p.x + 8, p.y - 49, 6).fill({ color: "#fff4c8", alpha: 0.95 });
          }
        // Draw animated pieces once so their bounds are known, then register
        // every static piece for culling.
        for (const update of animated) update(phase);
        const pad = 60;
        for (const layer of [ground, objects])
          for (const child of layer.children) {
            if (pinned.has(child)) continue;
            const b = child.getLocalBounds();
            if (!Number.isFinite(b.minX) || b.maxX < b.minX) continue;
            cullables.push({
              view: child,
              minX: b.minX + child.x - pad,
              minY: b.minY + child.y - pad,
              maxX: b.maxX + child.x + pad,
              maxY: b.maxY + child.y + pad,
            });
          }
      }
    }
    function goTo(place: Place) {
      if (current.current.disabled || interior || ride) return;
      const next = cityPath(city, position.current, entrance(place));
      path = next;
      pending = place;
      pendingPeer = null;
      if (
        !next.length &&
        Math.hypot(
          position.current.x - entrance(place).x,
          position.current.y - entrance(place).y,
        ) < 0.6
      ) {
        pending = null;
        current.current.onArrive(place);
      }
      follow = true;
    }
    function goHome(object: HomeObject) {
      if (!interior || shopInterior || current.current.disabled) return;
      pending = null;
      pendingDecor = null;
      pendingHome = object;
      path = findPath(position.current, object.stand, true, obstacles());
      follow = true;
      if (
        !path.length &&
        Math.hypot(
          position.current.x - object.stand.x,
          position.current.y - object.stand.y,
        ) < 0.6
      ) {
        facing = object.look;
        pendingHome = null;
        current.current.onHomeArrive(object);
      }
    }
    function goDecor(item: FurniturePlacement) {
      if (!interior || shopInterior || current.current.disabled) return;
      pendingHome = null;
      pending = null;
      pendingDecor = null;
      path = [];
      const route = furnitureApproach(
        current.current.layout,
        item,
        position.current,
      );
      if (!route) {
        current.current.onBlocked();
        return;
      }
      path = route.path;
      follow = true;
      if (!path.length) {
        facing = route.look;
        current.current.onDecorArrive(item);
      } else pendingDecor = { item, look: route.look };
    }
    function goExit() {
      if (!interior || shopInterior || current.current.disabled) return;
      pendingHome = null;
      pendingDecor = null;
      path = findPath(position.current, { x: 5, y: 9 }, true, obstacles());
      follow = true;
      if (path.length) pendingExit = true;
      else if (Math.hypot(position.current.x - 5, position.current.y - 9) < 0.6)
        current.current.onExit();
    }
    function goShop(id: string) {
      const config = venue(current.current.shopKind);
      const stops = config.stops;
      const stand = stops[id];
      if (!shopInterior || !stand || current.current.disabled) return;
      pendingHome = null;
      pendingDecor = null;
      pending = null;
      pendingShop = null;
      pendingPeer = null;
      path = findPath(position.current, stand, "shop", config.obstacles);
      follow = true;
      if (path.length) pendingShop = id;
      else if (
        Math.hypot(position.current.x - stand.x, position.current.y - stand.y) <
        0.6
      )
        current.current.onShopArrive(id);
      else current.current.onBlocked();
    }
    function goPeer(peer: OnlinePlayer) {
      if (current.current.disabled || ride) return;
      const target = { x: peer.position_x, y: peer.position_z };
      const routes = socialApproachPoints(position.current, target)
        .map((stand) => shopInterior
          ? findPath(position.current, stand, "shop", venue(current.current.shopKind).obstacles)
          : cityPath(city, position.current, stand))
        .filter((route) => route.length)
        .sort((a, b) => a.length - b.length);
      path = routes[0] ?? [];
      pending = null;
      pendingHome = null;
      pendingDecor = null;
      pendingShop = null;
      pendingPeer = peer;
      follow = true;
      if (!path.length && sociallyClose(position.current, target)) {
        playerWaveUntil = phase + WAVE_SECONDS;
        pendingPeer = null;
        current.current.onPeerArrive(peer);
      } else if (!path.length) {
        pendingPeer = null;
        current.current.onBlocked();
      }
    }
    const pointers = new Map<number, Point>();
    let down: Point | null = null,
      dragged = false,
      pinch = 0;
    const pointerDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      down = { x: e.clientX, y: e.clientY };
      dragged = false;
      el.setPointerCapture(e.pointerId);
    };
    const pointerMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const previous = pointers.get(e.pointerId)!;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) zoom = Math.max(0.4, Math.min(2, (zoom * distance) / pinch));
        pinch = distance;
        dragged = true;
        return;
      }
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7)
        dragged = true;
      if (dragged) {
        follow = false;
        pan.x += e.clientX - previous.x;
        pan.y += e.clientY - previous.y;
      }
    };
    const pointerUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      pinch = 0;
      if (e.type === "pointercancel") {
        down = null;
        return;
      }
      if (!dragged && current.current.editing) {
        const rect = el.getBoundingClientRect();
        current.current.onFloorPick(
          unproject(
            {
              x: (e.clientX - rect.left - world.x) / world.scale.x,
              y: (e.clientY - rect.top - world.y) / world.scale.y,
            },
            angle,
          ),
        );
        down = null;
        return;
      }
      // Taps are ignored while a ride is under way.
      if (!dragged && !current.current.disabled && !ride) {
        const rect = el.getBoundingClientRect();
        const screen = {
          x: (e.clientX - rect.left - world.x) / world.scale.x,
          y: (e.clientY - rect.top - world.y) / world.scale.y,
        };
        if (shopInterior) {
          const hit = [...shopViews]
            .sort((a, b) => b.view.zIndex - a.view.zIndex)
            .find(({ view }) => {
              const b = view.getLocalBounds();
              return (
                screen.x >= b.minX &&
                screen.x <= b.maxX &&
                screen.y >= b.minY &&
                screen.y <= b.maxY
              );
            });
          if (hit) {
            goShop(hit.id);
            down = null;
            return;
          }
        }
        if (!interior) {
          const tapped = residents.find((r) => {
            if (!r.rig?.visible) return false;
            const b = r.rig.getLocalBounds();
            return (
              screen.x >= r.rig.x + b.minX - 6 &&
              screen.x <= r.rig.x + b.maxX + 6 &&
              screen.y >= r.rig.y + b.minY &&
              screen.y <= r.rig.y + b.maxY + 6
            );
          });
          if (tapped) {
            greet(tapped);
            down = null;
            return;
          }
        }
        if (interior && !shopInterior) {
          const target = unproject(screen, angle);
          const onDoor =
            target.y > 9.2 && target.x > 4.2 && target.x < 6;
          const onTag = exitViews.some(({ children }) =>
            children.some((child) => {
              const b = child.getLocalBounds();
              return (
                screen.x >= b.minX &&
                screen.x <= b.maxX &&
                screen.y >= b.minY &&
                screen.y <= b.maxY
              );
            }),
          );
          if (onDoor || onTag) {
            goExit();
            down = null;
            return;
          }
        }
        pendingExit = false;
        const clicked = interior
          ? furniture.find(({ view }) => {
              const b = view.getLocalBounds();
              return (
                screen.x >= b.minX &&
                screen.x <= b.maxX &&
                screen.y >= b.minY &&
                screen.y <= b.maxY
              );
            })
          : undefined;
        if (clicked) {
          path = [];
          pendingDecor = null;
          pendingHome = null;
          current.current.onHomePick(clicked.object);
          down = null;
          return;
        }
        const decor = interior
          ? [...decorViews]
              .sort((a, b) => b.view.zIndex - a.view.zIndex)
              .find(({ view }) => {
                const b = view.getLocalBounds();
                return (
                  screen.x >= b.minX &&
                  screen.x <= b.maxX &&
                  screen.y >= b.minY &&
                  screen.y <= b.maxY
                );
              })
          : undefined;
        if (decor) {
          path = [];
          pendingHome = null;
          pendingDecor = null;
          current.current.onDecorPick(decor.item);
          down = null;
          return;
        }
        const target = unproject(
          {
            x: (e.clientX - rect.left - world.x) / world.scale.x,
            y: (e.clientY - rect.top - world.y) / world.scale.y,
          },
          angle,
        );
        const shop = !interior
          ? places().find(
              (p) =>
                target.x >= p.x &&
                target.x < p.x + p.w &&
                target.y >= p.y &&
                target.y < p.y + p.d,
            )
          : undefined;
        const item =
          interior && !shopInterior
            ? HOME_OBJECTS.find(
                (o) =>
                  target.x >= o.x &&
                  target.x < o.x + o.w &&
                  target.y >= o.y &&
                  target.y < o.y + o.d,
              )
            : undefined;
        if (item) {
          path = [];
          pendingDecor = null;
          pendingHome = null;
          current.current.onHomePick(item);
        } else if (shop) goTo(shop);
        else {
          const next = interior
            ? findPath(
                position.current,
                target,
                shopInterior ? "shop" : true,
                shopInterior ? venue(current.current.shopKind).obstacles : obstacles(),
              )
            : cityPath(city, position.current, target);
          if (next.length) {
            path = next;
            pending = null;
            pendingHome = null;
            pendingDecor = null;
            pendingPeer = null;
            pendingShop = null;
            follow = true;
          }
        }
      }
      down = null;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom = Math.max(0.4, Math.min(2, zoom - e.deltaY * 0.001));
    };
    let playerActor: CharacterRig | null = null;
    const peerActors: Container[] = [];
    (async () => {
      try {
        await app.init({
          resizeTo: el,
          background: "#ead8b8",
          antialias: true,
          resolution: Math.min(devicePixelRatio, 2),
          autoDensity: true,
          preference: "webgl",
        });
        if (disposed) {
          app.destroy(true, { children: true });
          return;
        }
        ready = true;
        el.appendChild(app.canvas);
        // TEMP-DEBUG: lets the browser check step the clock; remove before commit.
        (window as unknown as { __pixi: unknown }).__pixi = { app, pathLen: () => path.length };
        app.stage.addChild(world, edgeArrow);
        el.addEventListener("pointerdown", pointerDown);
        el.addEventListener("pointermove", pointerMove);
        el.addEventListener("pointerup", pointerUp);
        el.addEventListener("pointercancel", pointerUp);
        el.addEventListener("wheel", wheel, { passive: false });
        let oldInventory = "";
        app.ticker.maxFPS = 60;
        app.ticker.add((ticker) => {
          const state = current.current,
            dt = Math.min(ticker.deltaMS / 1000, 0.05);
          phase += dt;
          const inventory =
            state.player.inventory.join(",") +
            JSON.stringify(state.layout) +
            JSON.stringify(state.player.homeLights) +
            state.player.home +
            dayPhase(currentHour()) +
            state.activeFurniture;
          if (state.editing !== previousEditing) {
            path = [];
            pending = null;
            pendingHome = null;
            pendingPeer = null;
            previousEditing = state.editing;
            pendingDecor = null;
          }
          if (
            interior !== (state.inside || state.shop) ||
            shopInterior !== state.shop
          ) {
            interior = state.inside || state.shop;
            shopInterior = state.shop;
            angle = -1;
            position.current = shopInterior
              ? { ...venue(state.shopKind).spawn }
              : interior
                ? { x: 5, y: 6 }
                : { ...state.outsideSpawn };
            pendingShop = null;
            pendingDecor = null;
            path = [];
            pending = null;
            pendingHome = null;
            follow = true;
            focus = -1;
            // Residents populate every district once and keep living their
            // lives while the player is indoors.
            if (!residents.length) {
              const taken: string[] = [];
              residents = open.flatMap((tiles) => {
                const crowd = spawnResidents(tiles, Math.random, taken);
                taken.push(...crowd.map((r) => r.name));
                return crowd.map((r) => ({ ...r, rig: null }));
              });
            }
          }
          if (
            angle !== state.angle ||
            oldInventory !== inventory ||
            !ground.children.length
          ) {
            angle = state.angle;
            oldInventory = inventory;
            playerActor = null;
            peerActors.length = 0;
            rebuild();
            focus = -1;
          }
          if (focus !== state.focus) {
            focus = state.focus;
            follow = true;
            pan.x = pan.y = 0;
            const p = project(position.current, angle);
            camera.x = p.x;
            camera.y = p.y;
            zoom = state.zoom;
          }
          if (destination !== state.destination) {
            destination = state.destination;
            if (destination) {
              if (destination.startsWith("shop:")) goShop(destination.slice(5));
              const home = destination.startsWith("home:")
                ? homeObject(destination.slice(5))
                : undefined;
              if (home) goHome(home);
              if (destination.startsWith("decor:")) {
                const item = state.layout.find(
                  (item) => item.id === destination!.slice(6),
                );
                if (item) goDecor(item);
              }
              const place = places().find((p) => p.id === destination);
              if (place) goTo(place);
              // A bare map point, e.g. a car rapide stop.
              if (destination.startsWith("point:") && !interior) {
                const [x, y] = destination.slice(6).split(",").map(Number);
                path = cityPath(city, position.current, { x, y });
                pending = pendingHome = pendingShop = null;
                pendingDecor = null;
                pendingPeer = null;
                follow = true;
              }
            }
          }
          // ─── Rides: walk to the curb, the vehicle drives in, ride, walk on.
          if (state.ride && state.ride.id !== rideId && !interior) {
            rideId = state.ride.id;
            // A new trip can begin while the previous car is fading out.
            ride?.stopEngine?.();ride?.g?.destroy();ride?.effects?.destroy();
            const plan = state.ride;
            path = [...plan.walk];
            pending = pendingHome = pendingShop = null;
            pendingDecor = null;
            pendingPeer = null;
            follow = true;
            ride = {
              id: plan.id,
              plan,
              place: plan.place,
              stage: "walk",
              car: { ...plan.pickup },
              heading: { x: 1, y: 0 },
              route: [],
              g: null,
              effects: null,
              trail: [],
              stopEngine: null,
              fade: 1,
            };
            state.onRideStage("walk");
          }
          if (ride) {
            if (ride.stage === "walk" && !path.length) {
              // At the curb. Your own car is parked right here; taxis and
              // cars rapides drive in from down the road.
              ride.stage = "arrive";
              ride.route =
                ride.plan.kind === "car" ? [] : approachRoute(city, ride.plan.pickup);
              ride.car = { ...(ride.route.shift() ?? ride.plan.pickup) };
              state.onRideStage(ride.plan.kind === "car" ? "aboard" : "wait");
            }
            if (ride.stage !== "walk") {
              if (!ride.g) {
                ride.g = new Graphics();
                ride.g.tint = worldColor;
                objects.addChild(ride.g);
              }
              const carSpec=vehicle(ride.plan.vehicleId);
              const speed = ride.plan.kind==='car'?carSpec.speed:RIDE_SPEED[ride.plan.kind];
              ride.trail=ride.trail.map(p=>({...p,life:p.life-dt})).filter(p=>p.life>0);
              if (ride.route.length) {
                const step=advanceRoadVehicle(city,ride.car,ride.route,dt,speed);
                ride.car=step.point;
                if(step.heading)ride.heading=step.heading;
                if(step.blocked){ride.route=[];ride.stopEngine?.();ride.stopEngine=null;ride.stage='leave';ride.fade=0;state.onRideStage('done');}
                if(ride.plan.kind==='car'&&carSpec.topTier){
                  for(const p of step.traversed)ride.trail.push({...p,life:.25+(carSpec.effectLevel??0)*.1});
                  if(ride.trail.length>96)ride.trail.splice(0,ride.trail.length-96);
                }
              } else if (ride.stage === "arrive") {
                if (ride.plan.kind !== "car") honk();
                ride.stage = "aboard";
                ride.route = [...ride.plan.route];
                ride.stopEngine = engine(ride.plan.kind);
                state.onRideStage("aboard");
              } else if (ride.stage === "aboard") {
                // Drop-off: step out and walk the last few metres.
                ride.stopEngine?.();
                ride.stopEngine = null;
                position.current = { ...ride.plan.dropoff };
                path = [...ride.plan.finish];
                pending = ride.place;
                follow = true;
                if (!path.length && pending) {
                  pending = null;
                  state.onArrive(ride.place!);
                }
                ride.stage = "leave";
                ride.route = approachRoute(city, ride.plan.dropoff).reverse().slice(1);
                state.onRideStage("done");
              }
              if (ride.stage === "aboard") position.current = { ...ride.car };
              if (ride.stage === "leave") {
                if (!ride.route.length) ride.fade -= dt * 2;
                ride.g.alpha = Math.max(0, ride.fade);
              }
              if(ride.plan.kind==='car'&&carSpec.topTier){
                if(!ride.effects){ride.effects=new Graphics();objects.addChild(ride.effects);}
                drawVehicleEffects(ride.effects,carSpec,ride.trail,angle,window.matchMedia('(prefers-reduced-motion: reduce)').matches);
                ride.effects.alpha=Math.max(0,ride.fade);
              }
              drawVehicle(ride.g, ride.plan.kind, ride.car, ride.heading,ride.plan.vehicleId);
              if (ride.stage === "leave" && ride.fade <= 0) {
                ride.g.destroy();
                ride.effects?.destroy();
                ride = null;
              }
            }
          }
          for (const r of residents) {
            if (r.path.length) {
              const t = r.path[0],
                dx = t.x - r.position.x,
                dy = t.y - r.position.y,
                d = Math.hypot(dx, dy),
                step = dt * 1.4;
              r.facing = { x: dx, y: dy };
              if (d <= step) {
                r.position = { ...t };
                r.path.shift();
                if (!r.path.length) r.wait = 1.5 + Math.random() * 4;
              } else
                r.position = {
                  x: r.position.x + (dx / d) * step,
                  y: r.position.y + (dy / d) * step,
                };
            } else if ((r.wait -= dt) <= 0) {
              // Stroll to a random open tile within a few steps.
              r.path = [];
              for (let tries = 0; tries < 6 && !r.path.length; tries++) {
                const tx = Math.round(r.position.x + (Math.random() - 0.5) * 16),
                  ty = Math.round(r.position.y + (Math.random() - 0.5) * 16);
                if (canWalk(city, tx, ty))
                  r.path = cityPath(city, r.position, { x: tx, y: ty });
              }
              if (!r.path.length) r.wait = 1;
            }
          }
          lightClock += dt;
          if (lightClock >= 0.5) {
            lightClock = 0;
            const light = lighting(currentHour());
            // Indoors the lights are on: the room only dims a little.
            worldColor = worldTint(light, interior ? 0.35 : 1);
            lightLevel = interior ? 0 : light.lights;
            app.renderer.background.color = worldTint(light, 0.8);
            for (const layer of [ground, objects])
              for (const child of layer.children)
                if (nightLights.has(child)) child.alpha = lightLevel;
                else child.tint = worldColor;
          }
          animClock += dt;
          if (animClock >= 1 / 30) {
            for (const update of animated) update(phase);
            animClock = 0;
          }
          const walking = path.length && (!state.disabled || !!ride);
          // Standing still long enough brings out the phone.
          if (walking || ride || state.pose !== "idle") idleTime = 0;
          else idleTime += dt;
          // Passing a neighbour: wave, and they wave back a beat later.
          if (walking && !interior && !ride) {
            const greet = pickGreeting(
              position.current,
              [
                ...residents.map((r) => ({ id: "r:" + r.name, position: r.position })),
                ...sellers.map((sl) => ({ id: sl.id, position: sl.p })),
              ],
              lastGreeted,
              phase,
            );
            if (greet) {
              lastGreeted.set(greet, phase);
              playerWaveUntil = phase + WAVE_SECONDS;
              npcWaves.set(greet, {
                start: phase + WAVE_REPLY_DELAY,
                end: phase + WAVE_REPLY_DELAY + WAVE_SECONDS,
              });
            }
          }
          // Money earned: coins and the amount float up from the character.
          const balance = state.player.balance;
          if (lastBalance !== null && balance > lastBalance) {
            const at = playerActor
              ? { x: playerActor.x, y: playerActor.y }
              : project(position.current, angle);
            burst(balance - lastBalance, at);
          }
          lastBalance = balance;
          for (let i = bursts.length - 1; i >= 0; i--) {
            const b = bursts[i];
            b.age += dt;
            const life = b.age / 1.6;
            b.view.alpha = Math.max(0, 1 - life * life);
            b.view.children[0].y -= dt * 34;
            for (const c of b.coins) {
              c.g.x += c.vx * dt;
              c.g.y += c.vy * dt;
              c.vy += 40 * dt;
            }
            if (b.age >= 1.6) {
              b.view.destroy({ children: true });
              bursts.splice(i, 1);
            }
          }
          if (walking) {
            stepClock += dt;
            if (stepClock >= 0.3) {
              footstep();
              stepClock = 0;
            }
          } else stepClock = 0.27;
          if (walking) {
            const t = path[0],
              p = position.current,
              dx = t.x - p.x,
              dy = t.y - p.y,
              d = Math.hypot(dx, dy),
              step = dt * WALK_SPEED;
            facing = { x: dx, y: dy };
            if (d <= step) {
              position.current = { ...t };
              path.shift();
              if (!path.length && pendingExit) {
                pendingExit = false;
                state.onExit();
              }
              if (!path.length && pendingShop) {
                const id = pendingShop;
                pendingShop = null;
                facing = { x: 0, y: -1 };
                state.onShopArrive(id);
              }
              if (!path.length && pendingDecor) {
                const { item, look } = pendingDecor;
                pendingDecor = null;
                facing = look;
                state.onDecorArrive(item);
              }
              if (!path.length && pendingHome) {
                const object = pendingHome;
                pendingHome = null;
                facing = object.look;
                state.onHomeArrive(object);
              }
              if (!path.length && pending) {
                const place = pending;
                pending = null;
                state.onArrive(place);
              }
              if (!path.length && pendingPeer) {
                const peer = pendingPeer;
                pendingPeer = null;
                playerWaveUntil = phase + WAVE_SECONDS;
                facing = { x: peer.position_x - position.current.x, y: peer.position_z - position.current.y };
                state.onPeerArrive(peer);
              }
            } else
              position.current = {
                x: p.x + (dx / d) * step,
                y: p.y + (dy / d) * step,
              };
          }
          const p = project(position.current, angle);
          if (follow) {
            camera.x += (p.x - camera.x) * Math.min(1, dt * 7);
            camera.y += (p.y - camera.y) * Math.min(1, dt * 7);
            pan.x = pan.y = 0;
          }
          world.scale.set(zoom);
          preview.clear();
          if (shopInterior && state.shopSelection) {
            const item = SHOP_DISPLAYS.find(
              (item) => item.id === state.shopSelection,
            );
            if (item) {
              const r = footprint(item);
              preview
                .poly(
                  [
                    { x: r.x - 0.1, y: r.y - 0.1 },
                    { x: r.x + r.w + 0.1, y: r.y - 0.1 },
                    { x: r.x + r.w + 0.1, y: r.y + r.d + 0.1 },
                    { x: r.x - 0.1, y: r.y + r.d + 0.1 },
                  ].flatMap((p) => {
                    const q = project(p, angle);
                    return [q.x, q.y];
                  }),
                )
                .stroke({
                  color: "#f7d77d",
                  width: 3,
                  alpha: 0.7 + Math.sin(phase * 3) * 0.2,
                });
            }
          }
          if (interior && state.editing) {
            for (let n = 0; n <= 10; n++) {
              for (const [a, b] of [
                [
                  { x: n, y: 0 },
                  { x: n, y: 10 },
                ],
                [
                  { x: 0, y: n },
                  { x: 10, y: n },
                ],
              ]) {
                const p = project(a, angle),
                  q = project(b, angle);
                preview
                  .moveTo(p.x, p.y)
                  .lineTo(q.x, q.y)
                  .stroke({ color: "#fff4cc", alpha: 0.35, width: 1 });
              }
            }
            if (state.candidate) {
              const r = footprint(state.candidate);
              const ps = [
                { x: r.x, y: r.y },
                { x: r.x + r.w, y: r.y },
                { x: r.x + r.w, y: r.y + r.d },
                { x: r.x, y: r.y + r.d },
              ].map((p) => project(p, angle));
              preview
                .poly(ps.flatMap((p) => [p.x, p.y]))
                .fill({
                  color: state.placementIssue ? "#df775f" : "#76c48e",
                  alpha: 0.55,
                })
                .stroke({
                  color: state.placementIssue ? "#f0a38f" : "#d5f6b6",
                  width: 3,
                });
            }
          }
          world.position.set(
            app.screen.width / 2 - camera.x * zoom + pan.x,
            app.screen.height * 0.53 - camera.y * zoom + pan.y,
          );
          view.minX = -world.x / zoom;
          view.minY = -world.y / zoom;
          view.maxX = view.minX + app.screen.width / zoom;
          view.maxY = view.minY + app.screen.height / zoom;
          for (let i = speech.length - 1; i >= 0; i--) {
            const b = speech[i];
            b.age += dt;
            const q = project(b.r.position, angle);
            b.view.position.set(q.x, q.y - 128);
            b.view.alpha = b.age > 1.9 ? Math.max(0, 1 - (b.age - 1.9) / 0.4) : 1;
            if (b.age > 2.3) {
              b.view.destroy({ children: true });
              speech.splice(i, 1);
            }
          }
          questMarker.clear();
          edgeArrow.visible = false;
          const qt = state.questTarget;
          const space = shopInterior ? "shop" : interior ? "home" : "city";
          if (qt && qt.space === space && !ride) {
            let point: Point | null = "point" in qt ? qt.point : null;
            if (!("point" in qt)) {
              let best = Infinity;
              for (const r of residents) {
                if (qt.exclude.includes(r.name)) continue;
                const d = Math.hypot(r.position.x - position.current.x, r.position.y - position.current.y);
                if (d < best) {
                  best = d;
                  point = r.position;
                }
              }
            }
            if (point) {
              const q = project(point, angle);
              const lift = "point" in qt ? 70 : 132;
              const mx = q.x,
                my = q.y - lift + Math.sin(phase * 4) * 5;
              const sx = world.x + mx * zoom,
                sy = world.y + my * zoom;
              const margin = 40;
              if (sx > margin && sx < app.screen.width - margin && sy > margin && sy < app.screen.height - margin) {
                questMarker
                  .ellipse(q.x, q.y, 18, 8)
                  .stroke({ color: "#f3ce7d", width: 2, alpha: 0.6 + Math.sin(phase * 4) * 0.3 })
                  .poly([mx - 12, my - 16, mx + 12, my - 16, mx, my])
                  .fill("#f3ce7d")
                  .stroke({ color: "#5a3b12", width: 2 });
                questMarker.zIndex = 1e6;
              } else {
                const cx = app.screen.width / 2,
                  cy = app.screen.height / 2;
                const a = Math.atan2(sy - cy, sx - cx);
                const rx = cx - 56,
                  ry = cy - 120;
                const t = Math.min(rx / Math.abs(Math.cos(a) || 1e-6), ry / Math.abs(Math.sin(a) || 1e-6));
                edgeArrow.position.set(cx + Math.cos(a) * t, cy + Math.sin(a) * t);
                edgeArrow.rotation = a;
                edgeArrow.scale.set(1 + Math.sin(phase * 5) * 0.08);
                edgeArrow.visible = true;
              }
            }
          }
          for (const c of cullables)
            c.view.visible =
              c.maxX > view.minX &&
              c.minX < view.maxX &&
              c.maxY > view.minY &&
              c.minY < view.maxY;
          for (const building of buildings) {
            if (!building.visible) continue;
            const b = building.getLocalBounds();
            const obscures =
              building.zIndex > p.y &&
              p.x > b.minX &&
              p.x < b.maxX &&
              p.y - 30 > b.minY &&
              p.y - 30 < b.maxY;
            building.alpha +=
              ((obscures ? 0.38 : 1) - building.alpha) * Math.min(1, dt * 10);
          }
          // Avatar geometry updates at 20 Hz; static city geometry is retained.
          report += dt;
          if (report > 0.05) {
            report = 0;
            if (!playerActor) {
              playerActor = new CharacterRig();
              playerActor.tint = worldColor;
              objects.addChild(playerActor);
            }
            const seat =
              state.activeFurniture === "iso-sofa"
                ? state.layout.find((item) => item.id === "iso-sofa")
                : undefined;
            const seatRect = seat ? footprint(seat) : null;
            const visualPosition =
              shopInterior && state.shopKind === "cafe" && state.activeFurniture === "cafe-counter"
                ? { x: 6.75, y: 1.25 }
              : interior && state.pose === "sit" && seatRect
                ? {
                    x: seatRect.x + seatRect.w / 2,
                    y: seatRect.y + seatRect.d / 2,
                  }
                : interior && state.pose === "sleep"
                  ? { x: 1.4, y: 2.7 }
                  : interior && state.pose === "wash"
                    ? { x: 1.5, y: 8.3 }
                    : position.current;
            playerActor.update(
              visualPosition,
              angle,
              state.player,
              state.player.username,
              phase,
              path.length ? "walk" : state.pose,
              true,
              seat && state.pose === "sit"
                ? [
                    { x: 0, y: 1 },
                    { x: 1, y: 0 },
                    { x: 0, y: -1 },
                    { x: -1, y: 0 },
                  ][seat.rotation]
                : facing,
              phase < playerWaveUntil ? "wave" : idleGesture(idleTime),
            );
            if (seat && state.pose === "sit") {
              playerActor.zIndex += 40;
              playerActor.y -= 28;
            }
            // Shift only the label group; furniture geometry and navigation stay put.
            // Use the actual posed actor position so sitting/washing remain clear too.
            for (const tag of furnitureLabels) {
              const overlaps = Math.abs(tag.x - playerActor.x) < 78
                && tag.y > playerActor.y - 120 && tag.y < playerActor.y + 22;
              const target = overlaps
                ? (tag.x < playerActor.x ? -1 : 1) * (82 - Math.abs(tag.x - playerActor.x))
                : 0;
              tag.view.x += (target - tag.view.x) * 0.45;
            }
            state.onPosition(position.current);
            playerActor.visible = !(ride && ride.stage === "aboard");
            for (const r of residents) {
              // Only on-screen residents are drawn; the rest of the city keeps
              // strolling unseen.
              const q = project(r.position, angle);
              const near = !interior && onScreen(q.x, q.y, 120);
              if (!near) {
                if (r.rig) r.rig.visible = false;
                continue;
              }
              if (!r.rig) {
                r.rig = new CharacterRig();
                r.rig.tint = worldColor;
                objects.addChild(r.rig);
              }
              r.rig.visible = true;
              const wave = npcWaves.get("r:" + r.name);
              const waving = !!wave && phase >= wave.start && phase < wave.end;
              r.rig.update(
                r.position,
                angle,
                r.look,
                r.name,
                phase,
                r.path.length ? "walk" : "idle",
                false,
                waving
                  ? { x: position.current.x - r.position.x, y: position.current.y - r.position.y }
                  : r.facing,
                waving ? "wave" : "none",
              );
            }
            for (const sl of sellers) {
              if (!sl.rig.visible) continue;
              const wave = npcWaves.get(sl.id);
              const waving = !!wave && phase >= wave.start && phase < wave.end;
              sl.rig.update(
                sl.p,
                angle,
                sl.look,
                sl.name,
                phase,
                "idle",
                false,
                waving
                  ? { x: position.current.x - sl.p.x, y: position.current.y - sl.p.y }
                  : { x: 0, y: 1 },
                waving ? "wave" : "none",
              );
            }
            peerActors.splice(0).forEach((p) => p.destroy({ children: true }));
            if (!interior || shopInterior)
              for (const peer of state.peers) {
                if (
                  peer.position_x >= 0 &&
                  peer.position_x < CITY_W &&
                  peer.position_z >= 0 &&
                  peer.position_z < CITY_H
                )
                  {
                    const actor = person(
                      { x: peer.position_x, y: peer.position_z },
                      {
                        skinTone: peer.skin_tone,
                        hairStyle: peer.hair_style,
                        hairColor: peer.hair_color,
                        eyeShape: peer.eye_shape,
                        height: peer.height,
                        outfit: peer.outfit,
                        outfitColor: peer.outfit_color,
                      },
                      peer.username,
                      false,
                    );
                    actor.eventMode = "static";
                    actor.cursor = "pointer";
                    actor.on("pointertap", (event) => {
                      event.stopPropagation();
                      goPeer(peer);
                    });
                    peerActors.push(actor);
                  }
              }
          }
        });
      } catch (e) {
        if (!disposed)
          setError(
            e instanceof Error
              ? e.message
              : "Impossible de charger le quartier.",
          );
      }
    })();
    return () => {
      disposed = true;
      ride?.stopEngine?.();
      el.removeEventListener("pointerdown", pointerDown);
      el.removeEventListener("pointermove", pointerMove);
      el.removeEventListener("pointerup", pointerUp);
      el.removeEventListener("pointercancel", pointerUp);
      el.removeEventListener("wheel", wheel);
      if (ready) app.destroy(true, { children: true });
    };
  }, []);
  return (
    <div
      ref={host}
      className="absolute inset-0 touch-none"
      aria-label="Quartier isométrique interactif : toucher pour marcher, glisser pour regarder"
    >
      {error && (
        <div className="absolute inset-0 grid place-items-center bg-stone-900 p-8 text-white">
          <p>
            Le quartier ne peut pas démarrer. {error}
            <button
              className="block mt-4 underline"
              onClick={() => location.reload()}
            >
              Réessayer
            </button>
          </p>
        </div>
      )}
    </div>
  );
}
