"use client";
import { useEffect, useRef, useState } from "react";
import { Application, Assets, Container, Graphics, Sprite, Text, type Texture } from "pixi.js";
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
  districtAt,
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
  isSidewalk,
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
import { GARAGE_FIXTURES, VEHICLES, vehicle, type Vehicle } from "@/lib/garage";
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
import { renderQuality } from "@/lib/render-quality";
import { damping, wheelZoom } from "@/lib/camera-motion";
import { socialApproachPoints, sociallyClose } from "@/lib/player-social";
import { nearestContext, streetEvent, type StreetContext } from "@/lib/street-life";

/** Darkens a #rrggbb colour for the shaded side of a box. */
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))));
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
  /** Peer currently sharing a focused social interaction with the player. */
  socialPeerId: string | null;
  onArrive: (p: Place) => void;
  onPosition: (p: Point) => void;
  /** Nearby venue/action for the compact street interaction prompt. */
  onContext: (context: StreetContext | null) => void;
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
    type ArtView = { file: string; baseX: number; baseY: number };
    type LandmarkArt = ArtView & { coverage: number; views?: Partial<Record<1 | 2 | 3, ArtView>> };
    const landmarkTextures: Record<string, Partial<Record<0 | 1 | 2 | 3, Texture>>> = {};
    // Artwork is authored with its ground contact around 87% down the image.
    // Anchor that contact to the *centre* of the world footprint, not its
    // front edge; the latter displaced façades into the adjacent street.
    const landmarkArt: Record<string, LandmarkArt> = {
      "sandaga-market": { file: "sandaga-market-v1.webp", coverage: .9, baseX: .56, baseY: .87,
        views: {
          1: { file: "sandaga-market-angle1.webp", baseX: .52, baseY: .87 },
          2: { file: "sandaga-market-angle2.webp", baseX: .52, baseY: .87 },
          3: { file: "sandaga-market-angle3.webp", baseX: .52, baseY: .87 },
        },
      },
      "tour-diallo": { file: "plateau-office-v1.webp", coverage: .94, baseX: .53, baseY: .87,
        views: {
          1: { file: "plateau-office-angle1.webp", baseX: .51, baseY: .88 },
          2: { file: "plateau-office-angle2.webp", baseX: .51, baseY: .88 },
          3: { file: "plateau-office-angle3.webp", baseX: .51, baseY: .88 },
        },
      },
      "la-pointe": { file: "almadies-villa-v1.webp", coverage: .88, baseX: .52, baseY: .88,
        views: {
          1: { file: "almadies-villa-angle1.webp", baseX: .51, baseY: .88 },
          2: { file: "almadies-villa-angle2.webp", baseX: .51, baseY: .88 },
          3: { file: "almadies-villa-angle3.webp", baseX: .51, baseY: .88 },
        },
      },
      cafe: { file: "centre-cafe-v1.webp", coverage: .86, baseX: .59, baseY: .87, views: {
        1: { file: "centre-cafe-angle1.webp", baseX: .51, baseY: .87 },
        2: { file: "centre-cafe-angle2.webp", baseX: .51, baseY: .87 },
        3: { file: "centre-cafe-angle3.webp", baseX: .51, baseY: .87 },
      } },
      "fish-market": { file: "yoff-fish-market-v1.webp", coverage: .88, baseX: .51, baseY: .86, views: {
        1: { file: "yoff-fish-market-angle1.webp", baseX: .51, baseY: .87 },
        2: { file: "yoff-fish-market-angle2.webp", baseX: .51, baseY: .87 },
        3: { file: "yoff-fish-market-angle3.webp", baseX: .51, baseY: .87 },
      } },
      "grand-theatre": { file: "grand-theatre-v1.webp", coverage: .88, baseX: .59, baseY: .87, views: {
        1: { file: "grand-theatre-angle1.webp", baseX: .51, baseY: .87 },
        2: { file: "grand-theatre-angle2.webp", baseX: .51, baseY: .87 },
        3: { file: "grand-theatre-angle3.webp", baseX: .51, baseY: .87 },
      } },
    };
    const districtTextures: Partial<Record<NeighborhoodId, Partial<Record<0 | 1 | 2 | 3, Texture>>>> = {};
    const districtArt: Record<NeighborhoodId, LandmarkArt> = {
      sandaga: {file:"sandaga-home-v1.webp",coverage:.82,baseX:.51,baseY:.88,views:{
        1:{file:"sandaga-home-angle1.webp",baseX:.51,baseY:.88},2:{file:"sandaga-home-angle2.webp",baseX:.51,baseY:.88},3:{file:"sandaga-home-angle3.webp",baseX:.51,baseY:.88}}},
      plateau: {file:"plateau-residence-v1.webp",coverage:.82,baseX:.52,baseY:.88,views:{
        1:{file:"plateau-residence-angle1.webp",baseX:.51,baseY:.88},2:{file:"plateau-residence-angle2.webp",baseX:.51,baseY:.88},3:{file:"plateau-residence-angle3.webp",baseX:.51,baseY:.88}}},
      yoff: {file:"yoff-compound-v1.webp",coverage:.82,baseX:.54,baseY:.87,views:{
        1:{file:"yoff-compound-angle1.webp",baseX:.51,baseY:.87},2:{file:"yoff-compound-angle2.webp",baseX:.51,baseY:.87},3:{file:"yoff-compound-angle3.webp",baseX:.51,baseY:.87}}},
      almadies: {file:"almadies-home-v1.webp",coverage:.82,baseX:.51,baseY:.86,views:{
        1:{file:"almadies-home-angle1.webp",baseX:.51,baseY:.87},2:{file:"almadies-home-angle2.webp",baseX:.51,baseY:.87},3:{file:"almadies-home-angle3.webp",baseX:.51,baseY:.87}}},
      "centre-ville": {file:"centre-townhouse-v1.webp",coverage:.8,baseX:.59,baseY:.87,views:{
        1:{file:"centre-townhouse-angle1.webp",baseX:.51,baseY:.87},2:{file:"centre-townhouse-angle2.webp",baseX:.51,baseY:.87},3:{file:"centre-townhouse-angle3.webp",baseX:.51,baseY:.87}}},
      "grand-theatre": {file:"theatre-residence-v1.webp",coverage:.92,baseX:.51,baseY:.87,views:{
        1:{file:"theatre-residence-angle1.webp",baseX:.51,baseY:.87},2:{file:"theatre-residence-angle2.webp",baseX:.51,baseY:.87},3:{file:"theatre-residence-angle3.webp",baseX:.51,baseY:.87}}},
    };
    const streetTextures: Partial<Record<"palm" | "baobab" | "shade" | "mango-table" | "fabric-table" | "produce-table" | "spice-table" | "street-kiosk", Texture>> = {};
    const destinationArt: Record<string, LandmarkArt> = Object.fromEntries(
      (["wave", "salon", "fashion", "palais", "furniture", "arene-yoff", "dibiterie"] as const)
        .map((name) => [name, {
          file: `${name}-v1.webp`, coverage: name === "palais" ? .91 : .84,
          baseX: .51, baseY: .96,
          views: {
            1: { file: `${name}-angle1.webp`, baseX: .51, baseY: .96 },
            2: { file: `${name}-angle2.webp`, baseX: .51, baseY: .96 },
            3: { file: `${name}-angle3.webp`, baseX: .51, baseY: .96 },
          },
        }]),
    );
    const destinationTextures: Record<string, Partial<Record<0 | 1 | 2 | 3, Texture>>> = {};
    const el = host.current;
    const world = new Container(),
      ground = new Container(),
      objects = new Container(),
      actors = new Container(),
      atmosphere = new Graphics();
    atmosphere.eventMode = "none";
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
      zoom = props.zoom,
      targetZoom = props.zoom;
    let manualCamera = false;
    let walkingSpeed = 0;
    let lastContextId = "";
    let facing: Point = { x: 0, y: 1 };
    const buildings: Container[] = [];
    const buildingFrontY = new WeakMap<Container, number>();
    const buildingLots = new WeakMap<Container, Footprint>();
    function trackBuilding(c: Container, lot: Footprint) {
      buildings.push(c);
      buildingLots.set(c, lot);
      const corners = [
        project({x:lot.x,y:lot.y},angle),
        project({x:lot.x+lot.w,y:lot.y},angle),
        project({x:lot.x,y:lot.y+lot.d},angle),
        project({x:lot.x+lot.w,y:lot.y+lot.d},angle),
      ];
      buildingFrontY.set(c,Math.max(...corners.map(point=>point.y)));
    }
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
    const ambientCars: { g: Graphics; model: Vehicle; from: Point; to: Point; progress: number; speed: number }[] = [];
    // Social life: waves between neighbours, the idle phone, money bursts.
    let idleTime = 0,
      playerWaveUntil = -1,
      lastBalance: number | null = null;
    const lastGreeted = new Map<string, number>();
    const npcWaves = new Map<string, { start: number; end: number }>();
    const ambientSaid = new Map<string, number>();
    const vendorVisits = new Map<string, { sellerId: string; until: number }>();
    const lastExchange = new Map<string, number>();
    const exchanges: { view: Container; from: Point; to: Point; age: number }[] = [];
    let nextAmbientPair = 2;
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
    const worldLabels: Text[] = [];
    const socialFx = new Container();
    socialFx.eventMode = "none";
    const socialBubble = new Text({
      text: "💬 Naka nga def?",
      style: { fontFamily: "Arial", fontSize: 12, fontWeight: "700", fill: "#3a2d1e" },
    });
    socialBubble.anchor.set(.5);
    const socialBubbleBg = new Graphics();
    socialFx.addChild(socialBubbleBg, socialBubble);
    fx.addChild(socialFx);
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
      const active = vehicle(current.current.player.activeVehicle);
      const premiumLength = 1.5;
      const L = kind === "car-rapide" ? 2.4 : kind === "taxi" ? 1.5 : premiumLength,
        W = kind === "car-rapide" ? 1 : active.tier ? 0.94 : 0.85;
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
      }
      g.zIndex = project({ x: p.x + 0.5, y: p.y + 0.5 }, angle).y + 4;
    }
    function tree(x: number, y: number, palm = false, baobab = false) {
      const c = new Container(),
        p = project({ x, y }, angle);
      c.zIndex = p.y;
      c.position.set(p.x, p.y);
      objects.addChild(c);
      const shadow = new Graphics(),
        g = new Graphics();
      c.addChild(shadow, g);
      const art = streetTextures[baobab ? "baobab" : palm ? "palm" : "shade"];
      if (art) {
        shadow.ellipse(18, 7, palm ? 24 : baobab ? 34 : 28, 9)
          .fill({ color: "#243e28", alpha: .15 });
        const sprite = new Sprite(art);
        sprite.anchor.set(.5, .96);
        sprite.width = palm ? 82 : baobab ? 114 : 98;
        sprite.height = palm ? 110 : baobab ? 105 : 96;
        c.addChild(sprite);
        return;
      }
      // Stable silhouette variation, independent of camera rotation.
      const variety = Math.abs(Math.sin(x * 12.9898 + y * 78.233));
      g.scale.set(.82 + variety * .3, .86 + variety * .32);
      shadow.ellipse(18, 7, 28, 9).fill({ color: "#243e28", alpha: 0.15 });
      // Two-tone tapered trunk reads as illustrated bark instead of a flat line.
      g.moveTo(0, 0).lineTo(-3, -57).stroke({ width: baobab ? 21 : palm ? 8 : 9, color: "#7f5b38" });
      g.moveTo(-2, -2).lineTo(-5, -57).stroke({ width: 3, color: "#c1965e", alpha: .8 });
      if (baobab) {
        for (const [dx,dy] of [[-32,-75],[28,-78],[-11,-94],[12,-96]] as const)
          g.moveTo(-3,-54).quadraticCurveTo(dx*.48,-79,dx,dy)
            .stroke({width:8,color:"#775334",cap:"round"});
        for (const [dx,dy,rx,ry,color] of [
          [-27,-76,22,14,"#5d7941"],[26,-78,24,15,"#53733d"],
          [-10,-92,25,17,"#759553"],[15,-96,22,15,"#668747"],
        ] as const) g.ellipse(dx,dy,rx,ry).fill(color);
        g.moveTo(-14,-10).lineTo(-16,-31).moveTo(8,-8).lineTo(10,-29)
          .stroke({width:2,color:"#bc915a",alpha:.7});
      } else if (palm) {
        for (let ring=0;ring<5;ring++)
          g.moveTo(-7,-8-ring*10).lineTo(2,-12-ring*10).stroke({width:1.4,color:"#5f432d",alpha:.5});
        for (let i = 0; i < 7; i++) {
          const a = (i * Math.PI * 2) / 7;
          const tipX=Math.cos(a)*42,tipY=-46+Math.sin(a)*15;
          g.moveTo(-3, -57)
            .quadraticCurveTo(
              Math.cos(a) * 24,
              -82 + Math.sin(a) * 8,
              tipX,
              tipY,
            )
            .stroke({ width: 7, color: i % 2 ? "#537c46" : "#72944f" });
          for(let leaflet=1;leaflet<=3;leaflet++){
            const t=leaflet/4,lx=-3+(tipX+3)*t,ly=-57+(tipY+57)*t-12*Math.sin(t*Math.PI);
            g.moveTo(lx,ly).lineTo(lx+Math.cos(a+1.1)*13,ly+Math.sin(a+1.1)*9)
              .moveTo(lx,ly).lineTo(lx+Math.cos(a-1.1)*13,ly+Math.sin(a-1.1)*9)
              .stroke({width:2.5,color:i%2?"#608a4a":"#789d55",cap:"round"});
          }
        }
        g.circle(-10,-59,5).fill("#7a5a31").circle(3,-62,5).fill("#8d6635").circle(-2,-54,4).fill("#6c4d2a");
      } else
        {
          // Visible branch structure and an irregular layered crown make the
          // tree read as illustrated foliage rather than stacked circles.
          g.moveTo(-3,-47).lineTo(-21,-65)
            .moveTo(-4,-49).lineTo(16,-69)
            .moveTo(-5,-58).lineTo(-8,-79)
            .stroke({width:5,color:"#6e4d31",cap:"round"});
          for (const [dx, dy, rx, ry, col] of [
            [-4,-68,28,22,"#527843"],
            [-24,-57,22,19,"#668b4d"],
            [21,-57,24,20,"#456b3d"],
            [-14,-79,22,18,"#789a56"],
            [12,-80,21,17,"#668d4c"],
            [1,-91,17,14,"#89a75f"],
          ] as const)
            g.ellipse(dx,dy,rx,ry).fill(col);
          for (const [dx,dy,r] of [[-21,-73,5],[7,-87,5],[23,-66,4],[-3,-57,4]] as const)
            g.circle(dx,dy,r).fill({color:"#a7bd76",alpha:.68});
        }
      // Shear from the trunk base so the crown sways and the roots stay put.
      const seed = x * 1.7 + y * 0.9,
        reach = palm ? 0.06 : 0.035;
      animated.push((t) => {
        g.skew.x = Math.sin(t * 1.3 + seed) * reach;
      });
    }
    type StreetDetailKind = "produce"|"fish"|"planter"|"bollard"|"utility"|"cafe"|"poster"|"fabric"|"net"|"terrace"|"drum"|"garden"|"guard"|"laundry"|"shade"|"news"|"rope"|"flower"|"mango-cart"|"tailor"|"ceramic"|"event-lights";
    function streetDetail(kind: StreetDetailKind, x:number, y:number, color:string="#cf7b3f") {
      const c=new Container(),p=project({x:x+.5,y:y+.5},angle),g=new Graphics();
      c.zIndex=p.y+2;objects.addChild(c);c.addChild(g);
      if(kind==="mango-cart"){
        box(c,x+.04,y+.16,.92,.6,18,["#d8b37b","#795038","#a56a43"]);
        for(let i=0;i<11;i++)g.circle(p.x-14+(i%4)*9,p.y-24-Math.floor(i/4)*6,4)
          .fill(i%3===0?"#7b9e46":i%2?"#e3b337":"#ef9b2d");
        for(const dx of [-15,15])g.circle(p.x+dx,p.y+2,5).fill("#383c35").circle(p.x+dx,p.y+2,2).fill("#c8ad77");
        g.moveTo(p.x+25,p.y-14).lineTo(p.x+32,p.y-20).stroke({width:3,color:"#765038"});
      }else if(kind==="tailor"){
        box(c,x+.12,y+.28,.76,.46,12,["#c69c6c","#7b553c","#a2734f"]);
        for(let i=0;i<4;i++)g.roundRect(p.x-17+i*10,p.y-35,8,22,2)
          .fill(["#c95346","#e3b043","#318879","#4c71a5"][i])
          .stroke({width:1,color:"#f3dca9"});
        g.moveTo(p.x-20,p.y-37).lineTo(p.x+20,p.y-37).stroke({width:3,color:"#6a4934"});
      }else if(kind==="ceramic"){
        for(const [i,dx] of [-15,0,15].entries()){
          const height=18+(i%2)*7;
          g.poly([p.x+dx-6,p.y-height,p.x+dx+6,p.y-height,p.x+dx+9,p.y-3,p.x+dx-9,p.y-3])
            .fill(i===1?"#4e8b93":i===2?"#bd7b53":"#d9aa69");
          g.ellipse(p.x+dx,p.y-height,6,2).fill("#f1d4a4");
          g.moveTo(p.x+dx-6,p.y-10).lineTo(p.x+dx+6,p.y-10).stroke({width:2,color:"#f1d4a4"});
        }
      }else if(kind==="event-lights"){
        g.moveTo(p.x-24,p.y).lineTo(p.x-24,p.y-52).lineTo(p.x+24,p.y-52)
          .lineTo(p.x+24,p.y).stroke({width:3,color:"#755743"});
        for(let i=0;i<7;i++)g.circle(p.x-21+i*7,p.y-49,3)
          .fill(i%3===0?"#eac05d":i%2?"#d7808d":"#f3dda9");
      }else if(kind==="produce"){
        box(c,x+.08,y+.12,.82,.68,10,["#af7845","#754724","#925f35"]);
        for(let i=0;i<9;i++) g.circle(p.x-11+(i%3)*8,p.y-14-Math.floor(i/3)*5,4).fill(i%3===0?"#6e9b43":i%2?"#e8aa27":"#d76b38");
      }else if(kind==="fish"){
        box(c,x+.08,y+.12,.82,.68,9,["#89a9ad","#56777d","#719096"]);
        for(let i=0;i<3;i++){g.ellipse(p.x-9+i*9,p.y-14-i%2*3,8,3).fill("#d7e0d9");g.circle(p.x-4+i*9,p.y-15-i%2*3,1).fill("#25383a");}
      }else if(kind==="planter"){
        g.ellipse(p.x,p.y+2,13,4).fill({color:"#4c3c2b",alpha:.16});
        g.poly([p.x-12,p.y-15,p.x+12,p.y-15,p.x+8,p.y,p.x-8,p.y])
          .fill("#b87550").stroke({color:"#88563b",width:1.5});
        g.ellipse(p.x,p.y-15,12,4).fill("#624b35");
        for(let i=0;i<7;i++){
          const dx=(i-3)*4;
          g.moveTo(p.x,p.y-18).quadraticCurveTo(p.x+dx,p.y-31-i%2*4,p.x+dx*1.6,p.y-34-i%3*3)
            .stroke({color:i%2?"#4d7548":"#68905b",width:2.4});
          g.ellipse(p.x+dx*1.6,p.y-36-i%3*3,4,7)
            .fill(i%2?"#57824d":"#79a269");
        }
      }else if(kind==="bollard"){
        g.ellipse(p.x,p.y+1,8,3).fill({color:"#302d28",alpha:.18});g.roundRect(p.x-3,p.y-26,6,27,3).fill(color);g.rect(p.x-3,p.y-20,6,4).fill("#efe3c8");
      }else if(kind==="utility"){
        box(c,x+.14,y+.14,.72,.72,4,["#c7bca7","#9a8f7b","#b0a58f"]);
        box(c,x+.2,y+.2,.6,.6,25,["#78969a","#415b63","#5c7b81"],4);
        g.roundRect(p.x-10,p.y-33,20,19,1).fill("#53747b")
          .stroke({color:"#d4d9cc",width:1});
        for(let i=0;i<4;i++)g.moveTo(p.x-7,p.y-29+i*3).lineTo(p.x+6,p.y-29+i*3)
          .stroke({color:"#b7cbc4",width:1});
        g.circle(p.x+7,p.y-17,1.4).fill("#e2bb5d");
      }else if(kind==="cafe"){
        g.circle(p.x-8,p.y-13,6).fill("#efe2c5").circle(p.x+8,p.y-13,6).fill("#efe2c5");g.moveTo(p.x-8,p.y-7).lineTo(p.x-8,p.y).moveTo(p.x+8,p.y-7).lineTo(p.x+8,p.y).stroke({width:2,color:"#644a35"});
        g.ellipse(p.x,p.y-20,17,6).fill(color);g.moveTo(p.x,p.y-15).lineTo(p.x,p.y).stroke({width:3,color:"#765437"});
      }else if(kind==="poster"){
        g.moveTo(p.x,p.y).lineTo(p.x,p.y-43).stroke({width:3,color:"#4d504c"});g.roundRect(p.x-18,p.y-55,36,18,2).fill(color);g.rect(p.x-14,p.y-51,28,3).fill("#f3deb4");g.rect(p.x-14,p.y-45,20,3).fill("#f3deb4");
      }else if(kind==="fabric"){
        // Sandaga cloth wall: layered wax prints hanging from a timber rail.
        g.moveTo(p.x-25,p.y-48).lineTo(p.x+25,p.y-48).stroke({width:4,color:"#6e4a32"});
        const cloth=["#d54d3f","#e6ab2f","#27816c","#466fa7"];
        for(let i=0;i<4;i++){
          const x0=p.x-24+i*12;
          g.roundRect(x0,p.y-46,11,34+(i%2)*6,1).fill(cloth[i]);
          g.circle(x0+5,p.y-34,3).stroke({width:1,color:"#f7df9a",alpha:.8});
          g.moveTo(x0+2,p.y-23).lineTo(x0+9,p.y-16).stroke({width:1.5,color:"#f7df9a",alpha:.75});
        }
      }else if(kind==="net"){
        // Yoff fishing nets dry between two posts beside shallow fish baskets.
        g.moveTo(p.x-20,p.y).lineTo(p.x-20,p.y-45).moveTo(p.x+20,p.y).lineTo(p.x+20,p.y-45)
          .moveTo(p.x-20,p.y-40).lineTo(p.x+20,p.y-32).stroke({width:3,color:"#6e563d"});
        for(let i=0;i<6;i++) g.moveTo(p.x-18+i*7,p.y-40+i).lineTo(p.x-15+i*7,p.y-13)
          .stroke({width:1,color:"#5f8b87",alpha:.8});
        for(let i=0;i<4;i++) g.moveTo(p.x-17,p.y-34+i*6).lineTo(p.x+18,p.y-27+i*4)
          .stroke({width:1,color:"#5f8b87",alpha:.7});
      }else if(kind==="terrace"){
        g.ellipse(p.x,p.y-20,24,8).fill(color);g.moveTo(p.x,p.y-14).lineTo(p.x,p.y).stroke({width:3,color:"#765437"});
        for(const sx of [-17,17]){g.roundRect(p.x+sx-7,p.y-10,14,8,3).fill("#f0dec0");g.moveTo(p.x+sx,p.y-2).lineTo(p.x+sx,p.y+5).stroke({width:2,color:"#765437"});}
        g.roundRect(p.x-8,p.y-28,16,6,2).fill("#f8f0db");
      }else if(kind==="drum"){
        for(const dx of [-10,10]){
          g.ellipse(p.x+dx,p.y-25,8,4).fill("#ead3a5").stroke({color:"#5f3b2b",width:1});
          g.poly([p.x+dx-7,p.y-24,p.x+dx+7,p.y-24,p.x+dx+5,p.y,p.x+dx-5,p.y]).fill(dx<0?"#9b557b":"#bd694f");
          for(let n=-4;n<=4;n+=4)g.moveTo(p.x+dx+n,p.y-23).lineTo(p.x+dx+n*.7,p.y-2).stroke({width:1,color:"#f0c76e"});
        }
      }else if(kind==="garden"){
        g.roundRect(p.x-24,p.y-8,48,10,2).fill("#b88b5d");
        for(let i=0;i<7;i++){const dx=-20+i*7;g.ellipse(p.x+dx,p.y-22-Math.abs(3-i),6,15).fill(i%2?"#50784b":"#73965b");g.circle(p.x+dx+2,p.y-28,2).fill(i%3?"#e9b840":"#cf684e");}
      }else if(kind==="guard"){
        // Plateau palace and office approaches use a small formal sentry post.
        g.roundRect(p.x-9,p.y-36,18,36,2).fill("#f0e3c7").stroke({color:"#9e8c6d",width:2});
        g.poly([p.x-12,p.y-36,p.x,p.y-45,p.x+12,p.y-36]).fill(color);
        g.circle(p.x,p.y-20,4).fill("#3f5848");g.rect(p.x-4,p.y-15,8,15).fill("#315645");
      }else if(kind==="laundry"){
        // A lived-in residential line: wax-print cloth and everyday shirts.
        g.moveTo(p.x-26,p.y-46).lineTo(p.x+26,p.y-38).stroke({width:2,color:"#6d5a47"});
        const colors=["#d35a49","#e1ae38","#3b8876","#5a77a9","#f0d9ad"];
        for(let i=0;i<5;i++){const x0=p.x-23+i*11,y0=p.y-44+i*1.6;g.roundRect(x0,y0,8,15+(i%2)*5,1).fill(colors[i]);g.circle(x0+1,y0,1.5).fill("#6b4b31");}
      }else if(kind==="shade"){
        // Lightweight roadside shelter used by cafés and waiting pedestrians.
        g.moveTo(p.x-22,p.y).lineTo(p.x-22,p.y-38).moveTo(p.x+22,p.y).lineTo(p.x+22,p.y-38).stroke({width:3,color:"#75553b"});
        g.poly([p.x-27,p.y-40,p.x+17,p.y-48,p.x+27,p.y-36,p.x-18,p.y-29]).fill(color).stroke({width:2,color:shade(color,.68)});
        g.roundRect(p.x-16,p.y-10,32,7,2).fill("#9b6a43");
      }else if(kind==="news"){
        g.roundRect(p.x-13,p.y-31,26,31,2).fill("#365f67").stroke({color:"#e3c87b",width:2});
        g.rect(p.x-9,p.y-27,18,15).fill("#f4e6c8");g.rect(p.x-6,p.y-24,12,3).fill(color);g.rect(p.x-6,p.y-18,10,2).fill("#746758");
      }else if(kind==="rope"){
        // Fishing baskets, coiled rope and floats beside the Yoff waterfront.
        for(let i=0;i<3;i++)g.ellipse(p.x-10+i*9,p.y-5-i*2,8,4).stroke({width:3,color:i===2?"#487d83":"#9a7243"});
        for(let i=0;i<4;i++)g.circle(p.x-14+i*9,p.y-17-(i%2)*3,3).fill(i%2?"#e1ad35":"#cf5f49");
      }else{
        // Bougainvillea softens compound walls and premium coastal terraces.
        g.moveTo(p.x,p.y).lineTo(p.x-5,p.y-39).stroke({width:4,color:"#526b43"});
        for(let i=0;i<9;i++){const a=i*.82,dx=Math.sin(a)*16,dy=-12-i*3.2;g.ellipse(p.x+dx,p.y+dy,7,5).fill(i%3?"#b7597a":"#d8798f");}
      }
      // Painted details must sit in front of their box geometry: the utility
      // cabinet's vent and the market trays otherwise disappear into a cube.
      c.addChild(g);
      // Small wind response gives cloth, nets and signs a material presence
      // without continuously redrawing their geometry.
      if(kind==="fabric"||kind==="net"||kind==="poster"||kind==="laundry"||kind==="shade"){
        const seed=x*1.37+y*.73,reach=kind==="fabric"?.022:kind==="net"?.014:.009;
        animated.push((t)=>{c.skew.x=Math.sin(t*1.45+seed)*reach;});
      }
    }
    /** Walls, stepped roof and one band of projected windows per storey. */
    function building(c: Container, r: Footprint, h: number, color: string) {
      const hood = districtAt({x:r.x+r.w/2,y:r.y+r.d/2}).id;
      const roofs: Record<NeighborhoodId,[string,string,string]> = {
        "centre-ville":["#eadfc0","#b99d77","#d2b98f"],
        sandaga:["#e0bd91","#aa7955","#c99569"],
        plateau:["#d9dbd4","#8d9692","#b5b9ae"],
        almadies:["#f0e5cf","#b6afa1","#dbd2bb"],
        yoff:["#dccca9","#a78665","#c4ac81"],
        "grand-theatre":["#dfd0c2","#a68d94","#c5aeb0"],
      };
      const roof=roofs[hood];
      const roofProfile=Math.abs(Math.round(r.x*11+r.y*7+r.w*3+r.d))%4;
      const roofTop=(Math.floor(r.x*3+r.y*5)%3===0)?shade(roof[0],.94):roof[0];
      box(c, r.x + 0.3, r.y + 0.3, r.w, r.d, 2, [
        "#bda982",
        "#bda982",
        "#bda982",
      ]);
      box(c, r.x, r.y, r.w, r.d, h, ["#f4e3bf", color, shade(color, 0.88)]);
      const overhang=roofProfile===1?.04:roofProfile===3?.3:.15;
      box(c,r.x-overhang,r.y-overhang,r.w+overhang*2,r.d+overhang*2,
        h+(roofProfile===2?7:4),[roofTop,roof[1],roof[2]],h);
      if(roofProfile!==1){
        const inset=roofProfile===3?.75:.5;
        box(c,r.x+inset,r.y+inset,r.w-inset*2,r.d-inset*2,
          h+(roofProfile===2?16:11),
          [shade(roofTop,.98),shade(roof[1],.94),shade(roof[2],.93)],h+4);
      }
      const storeys = Math.max(1, Math.floor((h - 18) / 42));
      // About two thirds of the windows light up after dark; the panes sit
      // just in front of their building in the depth order.
      const lit = new Graphics();
      lit.zIndex = c.zIndex + 0.5;
      objects.addChild(glowing(lit));
      const sideDetails = new Graphics();
      c.addChild(sideDetails);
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
        // The visible return wall needs openings too; blank side faces made
        // even tall buildings read as extruded blocks at the isometric angle.
        for(let j=1;j<r.d;j+=1.35){
          const a=project({x:r.x+r.w+.018,y:r.y+j},angle),
            b=project({x:r.x+r.w+.018,y:r.y+Math.min(j+.54,r.d-.12)},angle);
          poly(sideDetails,[
            {x:a.x,y:a.y-bottom},{x:b.x,y:b.y-bottom},
            {x:b.x,y:b.y-top},{x:a.x,y:a.y-top},
          ],(j+s+r.x)%3<1?"#64828a":"#3f6871");
          sideDetails.moveTo(a.x,a.y-top).lineTo(b.x,b.y-top)
            .moveTo(a.x,a.y-bottom).lineTo(b.x,b.y-bottom)
            .stroke({width:2,color:"#ead8b4"});
          if((Math.floor(j)+s+r.y)%3!==0)
            poly(lit,[
              {x:a.x,y:a.y-bottom},{x:b.x,y:b.y-bottom},
              {x:b.x,y:b.y-top},{x:a.x,y:a.y-top},
            ],"#ffd98a");
        }
      }
      // Deterministic balconies, AC units and rooftop dishes give every mass
      // a lived-in Dakar silhouette without loading external art assets.
      const facade = new Graphics();
      c.addChild(facade);
      const frontPanel = (
        x0: number,
        x1: number,
        bottom: number,
        top: number,
        fill: string,
      ) => {
        const a=project({x:x0,y:r.y+r.d+.012},angle),
          b=project({x:x1,y:r.y+r.d+.012},angle);
        poly(facade,[
          {x:a.x,y:a.y-bottom},{x:b.x,y:b.y-bottom},
          {x:b.x,y:b.y-top},{x:a.x,y:a.y-top},
        ],fill);
        return {a,b};
      };

      // Senegalese street architecture is carried by the small layers: a
      // tiled plinth, shaded entry, framed windows and a few hand-built
      // details. These remain original vector primitives and rotate with the
      // existing four-view projection.
      const plinthA=project({x:r.x,y:r.y+r.d+.018},angle),
        plinthB=project({x:r.x+r.w,y:r.y+r.d+.018},angle);
      facade.moveTo(plinthA.x,plinthA.y-12).lineTo(plinthB.x,plinthB.y-12)
        .stroke({width:9,color:shade(color,.68),alpha:.9});
      facade.moveTo(plinthA.x,plinthA.y-17).lineTo(plinthB.x,plinthB.y-17)
        .stroke({width:2,color:"#ead0a0",alpha:.85});

      const doorX=r.x+.42,
        doorW=Math.min(.82,Math.max(.58,r.w*.18)),
        door=frontPanel(doorX,doorX+doorW,3,34,"#594637");
      facade.moveTo(door.a.x,door.a.y-34).lineTo(door.b.x,door.b.y-34)
        .stroke({width:3,color:"#e8c68f"});
      const knob={x:door.a.x+(door.b.x-door.a.x)*.72,y:door.a.y+(door.b.y-door.a.y)*.72-18};
      facade.circle(knob.x,knob.y,1.8).fill("#d7b45b");
      const awningA=project({x:doorX-.14,y:r.y+r.d+.12},angle),
        awningB=project({x:doorX+doorW+.14,y:r.y+r.d+.12},angle);
      facade.moveTo(awningA.x,awningA.y-39).lineTo(awningB.x,awningB.y-39)
        .stroke({width:roofProfile===1?12:7,color:(r.x+r.y)%2?"#b75d45":"#3f7d70"});

      // A short stoop grounds the facade and creates the same readable
      // threshold seen in dense life-simulation neighborhoods.
      box(c,doorX-.12,r.y+r.d+.02,doorW+.24,.34,4,
        ["#dbc69f","#9f896b","#b9a17d"]);
      box(c,doorX-.24,r.y+r.d+.28,doorW+.48,.32,2,
        ["#d2bc93","#927d61","#ad9673"]);

      // Window frames and shutters sit over the existing lit panes so the
      // facade keeps its depth and remains legible at mobile scale.
      for(let i=1;i<r.w;i++){
        if(i===1) continue;
        for(let s=0;s<storeys;s++){
          const bottom=23+s*42,top=Math.min(bottom+35,h-6);
          if(top-bottom<8) continue;
          const a=project({x:r.x+i,y:r.y+r.d+.025},angle),
            b=project({x:r.x+i+.5,y:r.y+r.d+.025},angle);
          facade.poly([a.x,a.y-bottom,b.x,b.y-bottom,b.x,b.y-top,a.x,a.y-top])
            .stroke({width:2,color:"#ead5ad"});
          facade.moveTo((a.x+b.x)/2,(a.y+b.y)/2-bottom)
            .lineTo((a.x+b.x)/2,(a.y+b.y)/2-top)
            .stroke({width:1,color:"#244f58",alpha:.75});
          if((i+s+r.x)%2===0){
            facade.moveTo(a.x-4,a.y-bottom).lineTo(a.x-4,a.y-top)
              .stroke({width:4,color:"#527d72"});
            facade.moveTo(b.x+4,b.y-bottom).lineTo(b.x+4,b.y-top)
              .stroke({width:4,color:"#527d72"});
          }
        }
      }
      if (h >= 52 && r.w >= 4 && roofProfile!==1) {
        for (let s = 0; s < storeys; s += 2) {
          const z = Math.min(h - 12, 31 + s * 42),
            a = project({ x: r.x + .55, y: r.y + r.d + .08 }, angle),
            b = project({ x: r.x + r.w - .55, y: r.y + r.d + .08 }, angle);
          facade.moveTo(a.x, a.y - z).lineTo(b.x, b.y - z).stroke({ width: 4, color: "#d3b488" });
          facade.moveTo(a.x, a.y - z - 9).lineTo(b.x, b.y - z - 9).stroke({ width: 2, color: "#795f49", alpha: .8 });
          for(let rail=0;rail<5;rail++){
            const t=rail/4,rx=a.x+(b.x-a.x)*t,ry=a.y+(b.y-a.y)*t;
            facade.moveTo(rx,ry-z).lineTo(rx,ry-z-9).stroke({width:1,color:"#795f49",alpha:.72});
          }
        }
      }
      if ((r.x + r.y) % 2 === 0) {
        const side = project({ x: r.x + r.w + .03, y: r.y + r.d * .62 }, angle);
        facade.roundRect(side.x - 8, side.y - Math.min(h - 14, 32), 16, 10, 2)
          .fill("#d9ddd5").stroke({color:"#78857f",width:1});
        for(let vent=0;vent<3;vent++) facade.moveTo(side.x-5,side.y-Math.min(h-14,30)+vent*2).lineTo(side.x+5,side.y-Math.min(h-14,30)+vent*2).stroke({width:1,color:"#87918c"});
      }
      if (h < 100 && r.w >= 4) {
        const roof=project({x:r.x+r.w*.34,y:r.y+r.d*.42},angle);
        facade.circle(roof.x,roof.y-h-9,9).fill("#d8d2bf").stroke({color:"#77796f",width:2});
        facade.moveTo(roof.x,roof.y-h).lineTo(roof.x+8,roof.y-h-14).stroke({color:"#5c615e",width:2});
      }
      // Rooftop silhouettes vary deterministically: water storage and a
      // shaded terrace are common Dakar details and break up boxy skylines.
      if(h<105&&r.w>=4&&r.d>=4){
        const variant=(Math.round(r.x+r.y+r.w))%2;
        if(variant===0){
          const tank=project({x:r.x+r.w*.72,y:r.y+r.d*.34},angle);
          facade.ellipse(tank.x,tank.y-h-19,10,4).fill("#303b39")
            .rect(tank.x-10,tank.y-h-19,20,16).fill("#374441")
            .ellipse(tank.x,tank.y-h-3,10,4).fill("#222c2a");
          facade.moveTo(tank.x-7,tank.y-h).lineTo(tank.x-7,tank.y-h+8)
            .moveTo(tank.x+7,tank.y-h).lineTo(tank.x+7,tank.y-h+8)
            .stroke({width:2,color:"#61513f"});
        }else{
          const left=project({x:r.x+r.w*.58,y:r.y+r.d*.28},angle),
            right=project({x:r.x+r.w*.88,y:r.y+r.d*.28},angle);
          facade.moveTo(left.x,left.y-h-4).lineTo(left.x,left.y-h-28)
            .moveTo(right.x,right.y-h-4).lineTo(right.x,right.y-h-28)
            .moveTo(left.x,left.y-h-27).lineTo(right.x,right.y-h-27)
            .stroke({width:3,color:"#76583d"});
          for(let slat=1;slat<4;slat++){
            const t=slat/4;
            facade.moveTo(left.x+(right.x-left.x)*t,left.y+(right.y-left.y)*t-h-27)
              .lineTo(left.x+(right.x-left.x)*t+7,left.y+(right.y-left.y)*t-h-21)
              .stroke({width:2,color:"#a77b4f"});
          }
        }
      }

      // District identity lives in the architecture rather than labels alone.
      // These lightweight facade layers reuse the retained vector renderer,
      // so the city gains local character without adding texture downloads.
      const cx=r.x+r.w/2,cy=r.y+r.d/2;
      const identity=DISTRICTS.find((d)=>
        cx>=d.bounds.x&&cx<d.bounds.x+d.bounds.w&&
        cy>=d.bounds.y&&cy<d.bounds.y+d.bounds.d)?.id;
      const left=project({x:r.x+.12,y:r.y+r.d+.032},angle),
        right=project({x:r.x+r.w-.12,y:r.y+r.d+.032},angle);
      if(identity==="sandaga"){
        // Market fronts: cloth canopies, hand-painted bands and roof laundry.
        const stripe=["#d4523f","#e4ad34","#31846d"][(Math.round(cx+cy))%3];
        facade.moveTo(left.x,left.y-42).lineTo(right.x,right.y-42)
          .stroke({width:10,color:stripe});
        for(let n=0;n<5;n++){
          const t=n/4,x=left.x+(right.x-left.x)*t,y=left.y+(right.y-left.y)*t;
          facade.moveTo(x,y-h-9).lineTo(x+5,y-h-14)
            .stroke({width:3,color:n%2?"#e8aa2f":"#3d856c"});
        }
        // Deep corrugated canopy and stacked shop fascia make the frontage
        // read as a dense market row rather than a residential box.
        box(c,r.x+.1,r.y+r.d+.04,r.w-.2,.72,47,
          [stripe,shade(stripe,.64),shade(stripe,.82)],39);
        if(r.w>=5) box(c,r.x+r.w*.58,r.y+.18,r.w*.28,Math.max(.9,r.d*.24),h+20,
          ["#d9a059","#9c6942","#bb7e4d"],h+10);
      }else if(identity==="plateau"){
        // Plateau: disciplined vertical glazing and pale civic stone bands.
        for(let n=1;n<4;n++){
          const t=n/4,x=left.x+(right.x-left.x)*t,y=left.y+(right.y-left.y)*t;
          facade.moveTo(x,y-20).lineTo(x,y-h+12)
            .stroke({width:5,color:"#5f8190",alpha:.72});
        }
        facade.moveTo(left.x,left.y-h*.55).lineTo(right.x,right.y-h*.55)
          .stroke({width:3,color:"#eee0c4",alpha:.85});
        // Civic and office towers finish with a crisp crown and rooftop mast.
        if(h>78){
          box(c,r.x+.35,r.y+.35,r.w-.7,r.d-.7,h+18,
            ["#d8ddd8",shade(color,.72),shade(color,.88)],h+10);
          const mast=project({x:r.x+r.w*.5,y:r.y+r.d*.5},angle);
          facade.moveTo(mast.x,mast.y-h-17).lineTo(mast.x,mast.y-h-42).stroke({width:2,color:"#59615e"});
          facade.circle(mast.x,mast.y-h-44,3).fill("#d7b758");
        }
      }else if(identity==="almadies"){
        // Coastal homes: whitewashed cornice and ocean-blue balcony glass.
        facade.moveTo(left.x,left.y-h+7).lineTo(right.x,right.y-h+7)
          .stroke({width:7,color:"#f6ead1"});
        if(h>48) facade.moveTo(left.x+8,left.y-h*.58).lineTo(right.x-8,right.y-h*.58)
          .stroke({width:6,color:"#65a9b7",alpha:.72});
        // White coastal villas use stepped terraces and timber pergolas.
        if(r.w>=5){
          box(c,r.x+r.w*.5,r.y+.25,r.w*.38,Math.max(1.1,r.d*.32),h+18,
            ["#f3e7cf","#c9a983","#dfc8a5"],h+8);
          const pa=project({x:r.x+.45,y:r.y+r.d*.3},angle),pb=project({x:r.x+r.w*.42,y:r.y+r.d*.3},angle);
          facade.moveTo(pa.x,pa.y-h-7).lineTo(pa.x,pa.y-h-27).moveTo(pb.x,pb.y-h-7).lineTo(pb.x,pb.y-h-27).moveTo(pa.x,pa.y-h-26).lineTo(pb.x,pb.y-h-26).stroke({width:3,color:"#9a704c"});
        }
      }else if(identity==="yoff"){
        // Yoff: Lebou-inspired geometric paint at pedestrian eye level.
        const motif=["#2d7e87","#d89535","#b95c48"];
        for(let n=0;n<6;n++){
          const t=(n+.5)/6,x=left.x+(right.x-left.x)*t,y=left.y+(right.y-left.y)*t-18;
          facade.poly([x-4,y,x,y-5,x+4,y,x,y+5]).fill(motif[n%3]);
        }
        // Low parapets, breeze blocks and roof rooms shape Lebou compounds.
        for(let n=0;n<Math.max(3,Math.floor(r.w));n++){
          const t=(n+.5)/Math.max(3,Math.floor(r.w)),x=left.x+(right.x-left.x)*t,y=left.y+(right.y-left.y)*t;
          facade.circle(x,y-h-4,3).stroke({width:2,color:"#efe0bd"});
        }
        if(r.w>=5) box(c,r.x+.45,r.y+.35,Math.max(1.4,r.w*.3),Math.max(1.2,r.d*.3),h+18,
          ["#e4c99f",shade(color,.76),shade(color,.9)],h+7);
      }else if(identity==="grand-theatre"){
        // Cultural quarter: rhythmic mural panels and brass trim.
        for(let n=0;n<4;n++){
          const t=(n+.5)/4,x=left.x+(right.x-left.x)*t,y=left.y+(right.y-left.y)*t;
          facade.roundRect(x-6,y-48,12,24,2)
            .fill({color:n%2?"#8f557e":"#c46c59",alpha:.72});
        }
        facade.moveTo(left.x,left.y-54).lineTo(right.x,right.y-54)
          .stroke({width:2,color:"#d9b85e"});
        // Performance quarter façades get a projecting marquee and fins.
        box(c,r.x+.12,r.y+r.d+.03,r.w-.24,.82,61,
          ["#d3b068","#7f526f","#a4617f"],52);
        for(let n=1;n<4;n++){
          const t=n/4,x=left.x+(right.x-left.x)*t,y=left.y+(right.y-left.y)*t;
          facade.moveTo(x,y-60).lineTo(x+4,y-h+10).stroke({width:3,color:"#d7bc74",alpha:.85});
        }
      }else if(identity==="centre-ville"){
        // Central park buildings: shaded arcades facing the civic green.
        for(let n=0;n<Math.max(2,Math.floor(r.w));n++){
          const t=(n+.5)/Math.max(2,Math.floor(r.w)),x=left.x+(right.x-left.x)*t,
            y=left.y+(right.y-left.y)*t;
          facade.moveTo(x-6,y-18).quadraticCurveTo(x,y-31,x+6,y-18)
            .stroke({width:3,color:"#76563f",alpha:.8});
        }
        // Park-facing buildings gain planted balconies and shaded galleries.
        if(h>50) for(let n=1;n<4;n++){
          const t=n/4,x=left.x+(right.x-left.x)*t,y=left.y+(right.y-left.y)*t;
          facade.ellipse(x,y-Math.min(h-12,48),7,4).fill(n%2?"#5f824f":"#77975c");
          facade.moveTo(x-7,y-Math.min(h-12,43)).lineTo(x+7,y-Math.min(h-12,43)).stroke({width:3,color:"#a1764e"});
        }
      }
      // Break the repeated box silhouette with deterministic architectural
      // pieces: exterior stairs, rooftop rooms, walled compounds and gates.
      const variant=Math.abs(Math.round(cx*7+cy*11))%4;
      if(h<105&&r.w>=5&&r.d>=4&&variant===1){
        box(c,r.x+r.w*.56,r.y+r.d*.2,Math.max(1.25,r.w*.28),Math.max(1.2,r.d*.3),h+25,
          ["#ead8b7",shade(color,.8),color],h+11);
        const rp=project({x:r.x+r.w*.7,y:r.y+r.d*.36},angle);
        facade.roundRect(rp.x-7,rp.y-h-20,14,18,1).fill("#496e73").stroke({color:"#eed9b0",width:2});
      }
      if(r.w>=5&&variant===2){
        for(let step=0;step<4;step++)
          box(c,r.x+r.w-.75-step*.38,r.y+r.d+.08+step*.18,.7,.55,5+step*7,
            ["#d9c39b","#8e775d","#b49a75"]);
        const railA=project({x:r.x+r.w-.8,y:r.y+r.d+.12},angle),
          railB=project({x:r.x+r.w-1.85,y:r.y+r.d+.72},angle);
        facade.moveTo(railA.x,railA.y-8).lineTo(railB.x,railB.y-31)
          .stroke({width:2,color:"#5f5144"});
      }
      if((identity==="yoff"||identity==="sandaga"||identity==="centre-ville")&&r.w>=5){
        const gateY=r.y+r.d+.62;
        const ga=project({x:r.x+.12,y:gateY},angle),gb=project({x:r.x+r.w-.12,y:gateY},angle);
        facade.moveTo(ga.x,ga.y).lineTo(ga.x,ga.y-18).lineTo(gb.x,gb.y-18).lineTo(gb.x,gb.y)
          .stroke({width:4,color:"#8b684b",alpha:.9});
        const mid={x:(ga.x+gb.x)/2,y:(ga.y+gb.y)/2};
        facade.moveTo(mid.x,mid.y-18).lineTo(mid.x,mid.y+1).stroke({width:3,color:"#4f453c"});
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
    const AMBIENT_LINES: Record<NeighborhoodId, string[]> = {
      "centre-ville": ["Naka nga def?", "On se retrouve au parc.", "Dakar dafa neex!"],
      sandaga: ["Ñaata la?", "Mango yi neex nañu!", "Bienvenue à Sandaga!"],
      plateau: ["Réunion à quinze heures.", "On se voit au bureau.", "Ça marche."],
      almadies: ["La brise est douce.", "On va à la plage?", "Teranga rek!"],
      yoff: ["La pêche est bonne.", "Jërëjëf!", "Le bateau arrive."],
      "grand-theatre": ["Ce soir, mbalax!", "Le spectacle commence.", "Waaw, magnifique!"],
    };
    function ambientSay(r: Resident & { rig: CharacterRig | null }, text: string) {
      if (ambientSaid.get(r.name) && phase - ambientSaid.get(r.name)! < 16) return;
      ambientSaid.set(r.name, phase);
      const view = new Container();
      const label = new Text({ text, style: { fontFamily: "Arial", fontSize: 11, fontWeight: "700", fill: "#3a2d1e" } });
      label.anchor.set(.5);
      const w=Math.min(154,label.width+18);
      view.addChild(new Graphics().roundRect(-w/2,-13,w,24,11).fill({color:"#fff8e7",alpha:.94}).stroke({color:"#d8b880",width:1}).poly([-4,11,4,11,0,17]).fill("#fff8e7"),label);
      fx.addChild(view);
      speech.push({view,r,age:0});
      // Keep the transient layer capped on mobile; discard the oldest bubble
      // rather than allowing an event crowd to allocate without bound.
      if(speech.length>4){const old=speech.shift();old?.view.destroy({children:true});}
    }
    function vendorExchange(r: Resident, seller: typeof sellers[number]){
      if((lastExchange.get(r.name)??-99)>phase-12)return;
      lastExchange.set(r.name,phase);
      const view=new Container(),token=new Text({text:"🛍️  + CFA",style:{fontFamily:"Arial",fontSize:12,fontWeight:"800",fill:"#ffd36a",stroke:{color:"#554026",width:3}}});
      token.anchor.set(.5);view.addChild(token);fx.addChild(view);
      exchanges.push({view,from:{...seller.p},to:{...r.position},age:0});
      if(exchanges.length>6){const old=exchanges.shift();old?.view.destroy({children:true});}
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
      worldLabels.length = 0;
      decorViews.length = 0;
      buildings.length = 0;
      ambientCars.length = 0;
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
        const officeInterior = shopInterior && current.current.shopKind === "office";
        const theatreInterior = shopInterior && current.current.shopKind === "theatre";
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
        if (theatreInterior) {
          // Grand Théâtre backstage: warm stage timber, technical consoles,
          // moving spotlights and just enough crew to feel like show night.
          box(objects, 6.7, .55, 2.65, 1.5, 34, ["#6d4536", "#3d2a25", "#57372e"]);
          box(objects, 6.85, .7, 2.35, 1.2, 40, ["#c18b59", "#704a35", "#986743"], 34);
          person({ x: 8, y: 7.2 }, { ...lookFor("Coumba"), outfitColor: "#7e3d32" }, "Coumba · régisseur", false);
          // Sound desk with faders and twin monitor speakers.
          box(objects, .55, .65, 2.65, 1.55, 31, ["#41494c", "#252d30", "#343c3f"]);
          for(let i=0;i<6;i++) box(objects,.78+i*.34,1.02,.12,.48,35+i%2*3,[i%2?"#d1974d":"#558b80","#273033","#394447"],31);
          box(objects,.72,.38,.52,.42,55,["#262c2f","#151a1c","#1d2325"],31); box(objects,2.48,.38,.52,.42,55,["#262c2f","#151a1c","#1d2325"],31);
          // Lighting console and an animated sweep across the stage.
          box(objects,.55,4.15,2.45,1.65,29,["#343d43","#20272b","#2b3338"]);
          for(let i=0;i<8;i++) box(objects,.75+(i%4)*.48,4.45+Math.floor(i/4)*.48,.22,.22,35,[i%3===0?"#d28a51":i%3===1?"#5c8790":"#8c5d7e","#303135","#474247"],29);
          const beams=new Graphics(); ground.addChild(beams); animated.push(time=>{beams.clear();const center=project({x:5.2+Math.sin(time*.55)*.7,y:4.2},angle),top=project({x:5.2,y:.35},angle);beams.moveTo(top.x-34,top.y-58).lineTo(center.x-30,center.y).lineTo(center.x+35,center.y).lineTo(top.x+34,top.y-58).closePath().fill({color:"#e8b864",alpha:.1});});
          // Raised stage, red curtains, microphone and floor marks.
          box(objects,3.9,2.9,2.6,2.8,24,["#9b6847","#583c31","#7a503c"]);
          box(objects,3.7,2.6,.24,3.35,82,["#873c35","#4b2928","#682f2d"]); box(objects,6.48,2.6,.24,3.35,82,["#873c35","#4b2928","#682f2d"]);
          const micAt=project({x:5.2,y:4.3},angle),mic=new Graphics();mic.zIndex=micAt.y+80;objects.addChild(mic);mic.moveTo(micAt.x,micAt.y-26).lineTo(micAt.x,micAt.y-70).stroke({color:"#2c3030",width:3});mic.circle(micAt.x,micAt.y-74,5).fill("#22282a");mic.ellipse(micAt.x,micAt.y-24,14,5).stroke({color:"#2c3030",width:2});
          // Ticket counter and velvet queue posts.
          box(objects,7,4.15,2.35,1.65,32,["#b58a55","#684c36","#906b48"]);box(objects,7.32,4.48,.7,.55,40,["#d7c08d","#826b4e","#ad8c63"],32);
          const queue=new Graphics();objects.addChild(queue);queue.zIndex=project({x:8.2,y:6.4},angle).y+20;[[7.3,6.25],[8.7,6.25]].forEach(([x,y])=>{const q=project({x,y},angle);queue.moveTo(q.x,q.y).lineTo(q.x,q.y-34).stroke({color:"#b38b45",width:4});queue.circle(q.x,q.y-36,5).fill("#d5ad59")});
          // A performer crosses the wings during the sound and light checks.
          const performer=new CharacterRig();performer.tint=worldColor;objects.addChild(performer);animated.push(time=>{const mix=(Math.sin(time*.6)+1)/2,from={x:3.4,y:6.8},to={x:6.7,y:6.7},p={x:from.x+(to.x-from.x)*mix,y:from.y+(to.y-from.y)*mix},forward=Math.cos(time*.6)>=0;performer.update(p,angle,{...lookFor("Aïda"),outfitColor:"#b85745"},"Aïda · artiste",time,"walk",false,forward?{x:2,y:0}:{x:-2,y:0})});
          for(const [id,text] of [["coumba","Coumba · Régisseur"],["sound","Régie son"],["lights","Console lumière"],["stage","Préparer le plateau"],["entrance","Entrée du public"],["exit","Sortie →"]] as const){const p=venueConfig.stops[id],q=project(p,angle),view=new Container(),selected=current.current.shopSelection===id;view.zIndex=10000;objects.addChild(view);view.addChild(new Graphics().roundRect(q.x-66,q.y-(id==="exit"?8:66),132,25,9).fill({color:selected?"#e0aa67":"#f5e5c9",alpha:.98}).stroke({color:selected?"#7e3d32":"#c8a77b",width:selected?2:1}));label(view,text,q.x,q.y-(id==="exit"?-4:54),10);shopViews.push({id,view})}
        } else if (officeInterior) {
          // Tour Diallo: a compact, polished Dakar office with four playable
          // work stations. Everything is built from the same lightweight
          // isometric primitives as the city so it stays fast on phones.
          box(objects, 6.55, .55, 2.9, 1.65, 34, ["#6f543e", "#3c3028", "#574234"]);
          box(objects, 6.72, .72, 2.55, 1.3, 40, ["#d5b47c", "#806247", "#aa825b"], 34);
          box(objects, 7.42, .9, .72, .46, 55, ["#263941", "#17252b", "#1d3037"], 40);
          person({ x: 7.95, y: .48 }, { ...lookFor("Diallo"), outfitColor: "#315b72" }, "M. Diallo · directeur", false);

          // Archive shelves and colour-coded binders.
          box(objects, .45, .55, 2.75, 1.8, 62, ["#967354", "#554233", "#745844"]);
          ["#bf684f", "#d5a347", "#527e86", "#7a668c", "#d17b4c"].forEach((color, index) => {
            box(objects, .68 + (index % 5) * .48, .7 + Math.floor(index / 5) * .55, .3, .42, 70, [color, shade(color, .62), shade(color, .8)], 62);
          });
          // Reception desk, monitor and in-trays.
          box(objects, .65, 4.15, 2.75, 1.7, 31, ["#587681", "#334b55", "#44616c"]);
          box(objects, 1.18, 4.53, .7, .46, 46, ["#26373c", "#172429", "#203037"], 31);
          for (let index = 0; index < 3; index++) box(objects, 2.25 + index * .3, 4.6, .24, .52, 37 + index * 3, ["#d9c9aa", "#8c7961", "#b5a083"], 31);
          // Meeting table, documents and four chairs.
          box(objects, 4.15, 3.25, 2.2, 2.8, 28, ["#b28759", "#654b36", "#8c6848"]);
          [[4.0,3.65],[6.35,3.65],[4.0,5.55],[6.35,5.55]].forEach(([x,y]) => box(objects, x, y, .42, .46, 25, ["#516774", "#2f414a", "#405661"]));
          for (let index = 0; index < 3; index++) box(objects, 4.55 + index * .5, 4.25, .34, .52, 32, ["#f1e5ca", "#a99372", "#cbb797"], 28);
          // Courrier counter with parcels ready for dispatch.
          box(objects, 6.75, 4.25, 2.55, 1.6, 30, ["#8c765b", "#524537", "#6e5b48"]);
          [[7.0,4.55,.7,.55],[7.82,4.5,.62,.7],[8.55,4.62,.45,.5]].forEach(([x,y,w,d], index) => box(objects, x, y, w, d, 38 + index * 4, ["#d2a967", "#81633e", "#aa814f"], 30));

          // Two coworkers animate through the open aisle without expensive AI.
          [
            { name: "Aïssatou", from: { x: 3.55, y: 7.1 }, to: { x: 5.55, y: 6.7 }, offset: 0, color: "#a95748" },
            { name: "Cheikh", from: { x: 6.1, y: 7.35 }, to: { x: 4.25, y: 6.55 }, offset: Math.PI, color: "#47727b" },
          ].forEach((worker) => {
            const rig = new CharacterRig(); rig.tint = worldColor; objects.addChild(rig);
            animated.push((time) => {
              const mix = (Math.sin(time * .56 + worker.offset) + 1) / 2;
              const p = { x: worker.from.x + (worker.to.x - worker.from.x) * mix, y: worker.from.y + (worker.to.y - worker.from.y) * mix };
              const forward = Math.cos(time * .56 + worker.offset) >= 0;
              rig.update(p, angle, { ...lookFor(worker.name), outfitColor: worker.color }, worker.name, time, "walk", false, forward ? { x: 2, y: -.4 } : { x: -2, y: .4 });
            });
          });

          for (const [id, text] of [["diallo", "M. Diallo · Directeur"], ["reception", "Accueil & priorités"], ["archives", "Salle des archives"], ["meeting", "Salle de réunion"], ["delivery", "Service courrier"], ["exit", "Sortie →"]] as const) {
            const p = venueConfig.stops[id], q = project(p, angle), view = new Container(), selected = current.current.shopSelection === id;
            view.zIndex = 10000; objects.addChild(view);
            view.addChild(new Graphics().roundRect(q.x - 68, q.y - (id === "exit" ? 8 : 66), 136, 25, 9).fill({ color: selected ? "#9fc6d7" : "#eef2e8", alpha: .98 }).stroke({ color: selected ? "#315b72" : "#b3c0b6", width: selected ? 2 : 1 }));
            label(view, text, q.x, q.y - (id === "exit" ? -4 : 54), 10); shopViews.push({ id, view });
          }
        } else if (fisheryInterior) {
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
        if(shopInterior && !garageInterior){
          // Every venue shares one interaction language: a floor halo marks
          // usable objects, expands on approach and becomes gold when active.
          for(const [id,stop] of Object.entries(venueConfig.stops)){
            const halo=new Graphics(),point=project(stop,angle);halo.zIndex=point.y-1;ground.addChild(halo);
            animated.push((time)=>{
              const selected=current.current.shopSelection===id,
                near=Math.hypot(position.current.x-stop.x,position.current.y-stop.y)<2.6,
                pulse=.5+.5*Math.sin(time*3.2+stop.x);
              halo.clear().ellipse(point.x,point.y,selected?24+pulse*3:near?20+pulse*2:14,selected?10:near?8:5)
                .fill({color:selected?"#f0bd55":near?"#f4df9b":"#fff1c8",alpha:selected?.28:near?.18:.07})
                .stroke({color:selected?"#f6ce72":near?"#ead28c":"#d5c59e",width:selected?3:1.5,alpha:selected?.95:near?.72:.34});
            });
          }

          // Customers follow small authored loops appropriate to the venue.
          // These are retained CharacterRigs—no per-frame allocation and no
          // full AI/pathfinder cost for background actors on mobile.
          const guestPlans: Partial<Record<VenueKind,Array<{name:string;from:Point;to:Point;color:string;pose?:CharacterPose}>>>={
            cafe:[{name:"Sokhna",from:{x:3.1,y:6.8},to:{x:3.7,y:4.9},color:"#a95b4a",pose:"dine"},{name:"Moussa B.",from:{x:6.8,y:7.1},to:{x:5.8,y:5.4},color:"#3f746d",pose:"sit"}],
            fashion:[{name:"Adama",from:{x:4.1,y:7.1},to:{x:4.2,y:3.8},color:"#b96e4d"},{name:"Nafi",from:{x:6.2,y:6.8},to:{x:5.8,y:3.6},color:"#55778b"}],
            salon:[{name:"Coumba S.",from:{x:3.3,y:6.8},to:{x:4.3,y:4.4},color:"#a05d78",pose:"sit"}],
            market:[{name:"Aminata",from:{x:4.1,y:6.8},to:{x:5.5,y:6.1},color:"#3f7f74"}],
            fishery:[{name:"Babacar",from:{x:3.8,y:6.7},to:{x:5.9,y:6.2},color:"#397d82"}],
            office:[{name:"Aïssatou",from:{x:3.5,y:7.1},to:{x:5.6,y:6.7},color:"#a95748"}],
            theatre:[{name:"Aïda",from:{x:3.4,y:6.8},to:{x:6.7,y:6.7},color:"#b85745"}],
          };
          // Venue-specific branches already render one hero worker; add only
          // guests not duplicated by those branches.
          const duplicateKinds:VenueKind[]=["market","fishery","office","theatre"];
          if(!duplicateKinds.includes(current.current.shopKind))
            for(const [index,guest] of (guestPlans[current.current.shopKind]??[]).entries()){
              const rig=new CharacterRig();rig.tint=worldColor;objects.addChild(rig);
              animated.push((time)=>{
                const cycle=(Math.sin(time*.48+index*Math.PI)+1)/2,
                  pausing=cycle>.84,
                  mix=pausing?1:cycle/0.84,
                  p={x:guest.from.x+(guest.to.x-guest.from.x)*mix,y:guest.from.y+(guest.to.y-guest.from.y)*mix},
                  forward=Math.cos(time*.48+index*Math.PI)>=0;
                rig.update(p,angle,{...lookFor(guest.name),outfitColor:guest.color},guest.name,time,pausing?(guest.pose??"idle"):"walk",false,forward?{x:guest.to.x-guest.from.x,y:guest.to.y-guest.from.y}:{x:guest.from.x-guest.to.x,y:guest.from.y-guest.to.y},pausing&&current.current.shopKind!=="salon"?"talk":"none");
              });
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
          } else if(item.id==="iso-armchair"){
            box(c,r.x+.18,r.y+.18,r.w-.36,r.d-.36,20,[spec.color,shade(spec.color,.63),shade(spec.color,.82)]);
            box(c,r.x+.28,r.y+.28,r.w-.56,r.d-.56,27,["#df9b6d","#a75e44","#c87b55"],20);
            const back=item.rotation%4;
            box(c,r.x+(back===3?r.w-.34:.12),r.y+(back===2?r.d-.34:.12),back%2?.22:r.w-.24,back%2?r.d-.24:.22,53,["#d88961","#8e523e","#b8694e"],18);
          } else if(item.id==="iso-tv"){
            box(c,r.x+.12,r.y+.12,r.w-.24,r.d-.24,18,["#a98258","#664a36","#826044"]);
            const p=project({x:r.x+r.w/2,y:r.y+r.d/2},angle),screen=new Graphics();c.addChild(screen);
            screen.roundRect(p.x-42,p.y-82,84,55,4).fill("#263238").stroke({color:"#687a7f",width:3});
            screen.roundRect(p.x-37,p.y-77,74,45,2).fill({color:"#8cc7d0",alpha:.9});
            screen.poly([p.x-37,p.y-77,p.x+15,p.y-77,p.x-20,p.y-32,p.x-37,p.y-32]).fill({color:"#d8eef0",alpha:.23});
            screen.moveTo(p.x,p.y-26).lineTo(p.x,p.y-17).moveTo(p.x-14,p.y-16).lineTo(p.x+14,p.y-16).stroke({color:"#384348",width:3});
          } else if(item.id==="iso-bookshelf"){
            box(c,r.x+.08,r.y+.08,r.w-.16,r.d-.16,72,[spec.color,shade(spec.color,.58),shade(spec.color,.78)]);
            for(let shelf=0;shelf<4;shelf++){
              const p=project({x:r.x+r.w/2,y:r.y+r.d+.01},angle),g=new Graphics();c.addChild(g);
              g.moveTo(p.x-18,p.y-15-shelf*15).lineTo(p.x+18,p.y-15-shelf*15).stroke({color:"#e1b778",width:3});
              for(let book=0;book<4;book++)g.roundRect(p.x-15+book*8,p.y-27-shelf*15,6,11,1).fill(["#b95848","#3d7c78","#d2a33e","#6c6086"][(book+shelf)%4]);
            }
          } else if(item.id==="iso-bed"){
            box(c,r.x+.1,r.y+.1,r.w-.2,r.d-.2,18,["#b89a77","#735c47","#917459"]);
            box(c,r.x+.16,r.y+.16,r.w-.32,r.d-.32,27,[spec.color,"#47777c","#5d9196"],18);
            box(c,r.x+.25,r.y+.25,r.w-.5,r.d*.42,31,["#eee1c9","#9eb6b2","#cbd2c3"],27);
            const p=project({x:r.x+r.w/2,y:r.y+.12},angle),head=new Graphics();c.addChild(head);
            head.roundRect(p.x-40,p.y-69,80,44,10).fill("#9a704d").stroke({color:"#d4aa70",width:3});
            for(let n=0;n<4;n++)head.circle(p.x-25+n*17,p.y-47,2).fill("#e2bd83");
          } else if(item.id==="iso-dresser"){
            box(c,r.x+.08,r.y+.08,r.w-.16,r.d-.16,50,[spec.color,shade(spec.color,.6),shade(spec.color,.8)]);
            const p=project({x:r.x+r.w/2,y:r.y+r.d+.01},angle),drawers=new Graphics();c.addChild(drawers);
            for(let n=0;n<3;n++){drawers.roundRect(p.x-31,p.y-46+n*14,62,12,1).stroke({color:"#e5b77b",width:2});drawers.circle(p.x,p.y-40+n*14,2).fill("#edcf8e");}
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
        const sidewalkColor: Record<NeighborhoodId,string> = {
          "centre-ville":"#dfd3b5", sandaga:"#dcc6a0", plateau:"#d1cfc4",
          almadies:"#e8d8bd", yoff:"#dccaa7", "grand-theatre":"#dbd0be",
        };
        for (let x = 0; x < CITY_W; x++)
          for (let y = 0; y < CITY_H; y++) {
            const d = districtOf(x, y);
            const water = isWater(x, y);
            const road = !water && !!city.road[y * CITY_W + x];
            const boulevard = road && BOULEVARDS.some((r) => within(r, x, y));
            // Later zones are drawn on top of earlier ones (e.g. park paths).
            const zone = [...d.zones].reverse().find((z) => within(z, x, y));
            // Broad, quiet surfaces replace the distracting checkerboard.
            const alt = (x * 17 + y * 31) % 29 === 0 ? 1 : 0;
            const nearStreet = !water && !isBeach(x,y) && isSidewalk(city,x,y);
            floor(
              chunkAt(x, y),
              x,
              y,
              1,
              1,
              water
                ? (x * 11 + y * 17) % 29 === 0 ? "#68aec4" : "#65abc2"
                : boulevard
                  ? "#6d716e"
                  : road
                    ? d.road
                    : isBeach(x, y)
                      ? ["#f2e3bd", "#efddb2"][alt]
                      : nearStreet
                        ? sidewalkColor[d.id]
                      : zone
                        ? zone.colors[alt]
                        : d.ground[alt],
            );
            if (!water) {
              const atRoad=(nx:number,ny:number)=>nx>=0&&ny>=0&&nx<CITY_W&&ny<CITY_H&&!!city.road[ny*CITY_W+nx];
              if (road) {
                const bands = [...d.roads, ...BOULEVARDS];
                const covers = (r: {x:number;y:number;w:number;d:number}) => x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.d;
                const horizontal = bands.find(r=>r.w>r.d&&covers(r));
                const vertical = bands.find(r=>r.d>r.w&&covers(r));
                // Restrained lane dashes keep roads readable without turning
                // every junction into a field of zebra stripes. Crosswalks
                // belong to authored landmark intersections instead.
                if(horizontal&&!vertical&&x%4===0&&y===Math.floor(horizontal.y+horizontal.d/2))
                  floor(chunkAt(x,y),x+.18,horizontal.y+horizontal.d/2,.64,.045,"#ddd6c4");
                if(vertical&&!horizontal&&y%4===0&&x===Math.floor(vertical.x+vertical.w/2))
                  floor(chunkAt(x,y),vertical.x+vertical.w/2,y+.18,.045,.64,"#ddd6c4");
                // Patched asphalt and occasional drains stop the carriageway
                // reading as a perfectly flat ribbon while staying subtle.
                if((x*13+y*7)%31===0)
                  floor(chunkAt(x,y),x+.18,y+.22,.46,.3,shade(d.road,.9));
                if((x*5+y*17)%37===0)
                  floor(chunkAt(x,y),x+.08,y+.08,.36,.07,"#4c5351");
              } else if (!isBeach(x,y)) {
                if(nearStreet){
                  // Full-width paving, with expansion joints and a clear kerb.
                  const joint=d.id==="plateau"?"#a9aaa5":d.id==="yoff"?"#c4b28f":"#bcb49f";
                  floor(chunkAt(x,y),x+.02,y+.02,.96,.018,joint);
                  floor(chunkAt(x,y),x+.02,y+.02,.018,.96,joint);
                  if(d.id==="plateau"&&(x+y)%3===0)
                    floor(chunkAt(x,y),x+.22,y+.47,.56,.025,"#aaaead");
                  if(d.id==="sandaga"&&(x*7+y)%5===0)
                    floor(chunkAt(x,y),x+.15,y+.76,.24,.035,"#b99a6c");
                }
                // Pale raised-looking curb/sidewalk inset along every street edge.
                const curb=d.id==="plateau"?"#d8d3c7":d.id==="almadies"?"#eadfc4":d.id==="sandaga"?"#d4b27c":"#d9c9aa";
                if(atRoad(x-1,y)) floor(chunkAt(x,y),x,y+.05,.13,.9,curb);
                if(atRoad(x+1,y)) floor(chunkAt(x,y),x+.87,y+.05,.13,.9,curb);
                if(atRoad(x,y-1)) floor(chunkAt(x,y),x+.05,y,.9,.13,curb);
                if(atRoad(x,y+1)) floor(chunkAt(x,y),x+.05,y+.87,.9,.13,curb);
                // Local paving language: Plateau granite, Almadies blue-grey
                // accents, Sandaga ochre dust, park stone and Yoff sand.
                if(!nearStreet&&(x*11+y*19)%23===0){
                  const paving=d.id==="plateau"?"#bbb8af":d.id==="almadies"?"#b8cbc5":d.id==="sandaga"?"#bd9163":d.id==="yoff"?"#cfb184":d.id==="grand-theatre"?"#c6b4bd":"#b9ae88";
                  floor(chunkAt(x,y),x+.25,y+.26,.5,.045,paving);
                  floor(chunkAt(x,y),x+.25,y+.7,.5,.045,paving);
                }
                if(zone&&!nearStreet&&!city.solid[y*CITY_W+x]){
                  if(d.id==="plateau"&&((x+y)%3===0)){
                    floor(chunkAt(x,y),x+.08,y+.08,.84,.025,"#b5b2a9");
                    floor(chunkAt(x,y),x+.08,y+.08,.025,.84,"#b5b2a9");
                  }else if(d.id==="grand-theatre"&&(x+y)%4===0){
                    floor(chunkAt(x,y),x+.18,y+.18,.64,.035,"#b59aa4");
                  }else if(d.id==="sandaga"&&(x*3+y)%6===0){
                    floor(chunkAt(x,y),x+.2,y+.36,.32,.06,"#a7835d");
                  }else if((d.id==="almadies"||d.id==="yoff")&&(x+y)%5===0){
                    floor(chunkAt(x,y),x+.36,y+.55,.14,.035,"#b9ac88");
                  }
                }
                // Sparse aggregate marks stop large lots reading as flat color fields.
                if((x*17+y*11)%19===0) floor(chunkAt(x,y),x+.68,y+.22,.08,.06,shade(d.ground[0],.82));
              }
            }
            if (water) waterTiles.push({ x, y });
          }
        // Open sea beyond the north and east edges of the map, so the
        // Atlantic runs on to the horizon instead of stopping at the border.
        const SEA_MARGIN = 14;
        for (let x = -SEA_MARGIN; x < CITY_W + SEA_MARGIN; x++)
          for (let y = -SEA_MARGIN; y < CITY_H + SEA_MARGIN; y++) {
            if (x >= 0 && y >= 0 && x < CITY_W && y < CITY_H) continue;
            if (!(y < COAST_NORTH || x >= COAST_EAST)) continue;
            floor(chunkAt(x, y), x, y, 1, 1, (x * 11 + y * 17) % 29 === 0 ? "#68aec4" : "#65abc2");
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
          const foam = waterTiles.filter((p) => (p.x * 7 + p.y * 3) % 13 === 0);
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
              const a = project({ x: p.x + .17 + drift, y: p.y + .46 }, angle);
              const b = project({ x: p.x + .68 + drift, y: p.y + .46 }, angle);
              waves.moveTo(a.x, a.y)
                .quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 3, b.x, b.y)
                .stroke({ color: "#d8eef2", width: 1.2,
                  alpha: .35 + Math.sin(t * 2 + p.x) * .16 });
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
          // Distant seabirds give the coastline scale without sprite assets.
          const birds=new Graphics();objects.addChild(birds);pinned.add(birds);
          animated.push((t)=>{
            birds.clear();
            for(let i=0;i<7;i++){
              const anchor=project({x:8+i*15,y:3.2+(i%3)*.55},angle),drift=(t*10+i*37)%140-70,bob=Math.sin(t*1.8+i)*5;
              if(!onScreen(anchor.x+drift,anchor.y+bob,80))continue;
              const flap=Math.sin(t*5+i)*3;
              birds.moveTo(anchor.x+drift-7,anchor.y+bob+flap).quadraticCurveTo(anchor.x+drift-3,anchor.y+bob-4,anchor.x+drift,anchor.y+bob)
                .quadraticCurveTo(anchor.x+drift+3,anchor.y+bob-4,anchor.x+drift+7,anchor.y+bob-flap).stroke({width:1.6,color:"#3f5354",alpha:.65});
            }
          });
        }
        // Authored beach clusters: towels, boards, shells and palms create a
        // destination rather than a bare sand strip. They remain lightweight
        // vector art and share the same four camera rotations.
        const beachClusters=[
          {x:7,y:5.5,color:"#d75d49"},{x:13,y:5.25,color:"#3e8391"},{x:27,y:5.5,color:"#e3ad38"},
          {x:79,y:5.4,color:"#418b92"},{x:91,y:5.2,color:"#d56a4e"},{x:101,y:6,color:"#e2aa36"},
        ];
        for(const [index,item] of beachClusters.entries()){
          const c=new Container(),p=project({x:item.x,y:item.y},angle),art=new Graphics();c.zIndex=p.y+3;objects.addChild(c);c.addChild(art);
          // Woven towel with a contrasting stripe.
          art.poly([p.x-22,p.y-4,p.x+9,p.y-17,p.x+29,p.y-7,p.x-3,p.y+7]).fill(item.color).stroke({color:"#f4dfb5",width:1.5});
          for(let line=0;line<3;line++)art.moveTo(p.x-14+line*9,p.y-7-line*3).lineTo(p.x+16+line*5,p.y-13+line*4).stroke({color:"#f7d68c",width:2,alpha:.8});
          // Upright surfboard with a Dakar-inspired chevron.
          const sx=p.x+(index%2?31:-31),sy=p.y-3;
          art.moveTo(sx,sy).bezierCurveTo(sx-8,sy-18,sx-7,sy-50,sx,sy-62).bezierCurveTo(sx+7,sy-50,sx+8,sy-18,sx,sy).fill(index%2?"#f0bd49":"#e8eee4").stroke({color:"#546d6c",width:2});
          art.poly([sx-5,sy-30,sx,sy-38,sx+5,sy-30,sx,sy-22]).fill(item.color);
          for(let shell=0;shell<3;shell++)art.circle(p.x-30+shell*13,p.y+10+(shell%2)*3,2).stroke({color:"#c89561",width:1});
        }
        const illustratedLots = new Set(DISTRICTS.map((district) => {
          const closest=district.props.filter((prop)=>prop.kind==="block"&&prop.w>=4&&prop.d>=4)
            .sort((a,b)=>Math.hypot(a.x-district.spawn.x,a.y-district.spawn.y)-Math.hypot(b.x-district.spawn.x,b.y-district.spawn.y))[0];
          return closest?`${closest.x},${closest.y}`:"";
        }));
        for (const prop of DISTRICTS.flatMap((d) => d.props)) {
          const { x, y, w, d } = prop;
          const color = prop.color ?? "#d0c8a7";
          if (prop.kind === "fountain") {
            const basin=new Container(),center=project({x:x+w/2,y:y+d/2},angle);
            basin.zIndex=center.y+12;objects.addChild(basin);
            box(basin,x,y,w,d,8,["#dfd2b5","#9f927a","#c3b396"]);
            box(basin,x+.24,y+.24,w-.48,d-.48,9,["#5ea8ac","#367c84","#4a939a"]);
            // Stone coping around the pool keeps the water visually inset.
            const coping=new Graphics();basin.addChild(coping);
            const corners=[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}]
              .map(point=>project(point,angle));
            coping.poly(corners.flatMap(point=>[point.x,point.y-10]))
              .stroke({color:"#f3e6ce",width:5});
            box(basin,x+w/2-.42,y+d/2-.42,.84,.84,28,
              ["#e9ddc7","#aa9a80","#cdbca1"]);
            box(basin,x+w/2-.7,y+d/2-.7,1.4,1.4,3,
              ["#eee5d2","#a99b83","#d2c4a9"],27);
            const spray=new Graphics();basin.addChild(spray);
            animated.push((t)=>{
              spray.clear();
              for(let i=0;i<4;i++){
                const a=t*1.8+i*Math.PI/2,reach=18+Math.sin(t*1.7+i)*2;
                spray.moveTo(center.x,center.y-39)
                  .quadraticCurveTo(center.x+Math.cos(a)*reach*.55,center.y-60,
                    center.x+Math.cos(a)*reach,center.y-15+Math.sin(a)*7)
                  .stroke({color:"#e3f4e9",width:1.6,alpha:.6});
              }
              spray.ellipse(center.x,center.y-38,4,2).fill({color:"#f1f8ea",alpha:.8});
            });
          } else if (prop.kind === "bench") {
            const alongX = w > d;
            // A readable park bench rather than the old solid brown cube.
            const seat = ["#d7a266", "#805333", "#aa7448"];
            const metal = ["#59625b", "#333d39", "#434d47"];
            if (alongX) {
              box(objects, x+.12, y+.16, .16, d-.32, 8, metal);
              box(objects, x+w-.28, y+.16, .16, d-.32, 8, metal);
              box(objects, x+.06, y+.08, w-.12, d-.2, 7, seat, 9);
              box(objects, x+.08, y+.06, w-.16, .12, 16, seat, 9);
            } else {
              box(objects, x+.16, y+.12, w-.32, .16, 8, metal);
              box(objects, x+.16, y+d-.28, w-.32, .16, 8, metal);
              box(objects, x+.08, y+.06, w-.2, d-.12, 7, seat, 9);
              box(objects, x+.06, y+.08, .12, d-.16, 16, seat, 9);
            }
          }
          else if (prop.kind === "billboard") {
            const c=new Container(),p=project({x:x+w/2,y:y+d/2},angle),signColor=prop.color??"#e2a62f";
            c.zIndex=p.y+70;objects.addChild(c);
            box(c,x+w*.18,y+d*.35,w*.12,d*.2,58,["#62574a","#3f3932","#50483f"]);
            box(c,x+w*.7,y+d*.35,w*.12,d*.2,58,["#62574a","#3f3932","#50483f"]);
            box(c,x,y,w,d,82,[signColor,shade(signColor,.62),shade(signColor,.82)],58);
            label(c,prop.label??"DAKAR",p.x,p.y-73,9,"#fff4cf");
          }
          else if (prop.kind === "block") {
            const c=new Container();
            c.zIndex=project({x:x+w/2,y:y+d/2},angle).y+24;objects.addChild(c);trackBuilding(c,prop);
            const hood = districtAt(prop).id;
            const angleView=angle as 0 | 1 | 2 | 3;
            const primary=illustratedLots.has(`${x},${y}`);
            // Only the district's signature building uses illustration art.
            // Repeating free-standing sprites on every lot made the map read
            // as a collage and broke its visual hierarchy at wide zooms.
            const art=districtArt[hood];
            const views=districtTextures[hood];
            const ownTexture=primary?views?.[angleView]:undefined;
            const texture=ownTexture??(primary?views?.[0]:undefined);
            if(texture){
              const foot=project({x:x+w/2,y:y+d/2},angle);
              const house=new Sprite(texture);
              const view=ownTexture&&angleView!==0?art.views?.[angleView]:undefined;
              house.anchor.set(view?.baseX??art.baseX,view?.baseY??art.baseY);
              house.position.set(foot.x,foot.y);
              const scale=(w+d)*32*art.coverage/texture.width;
              // Only mirror the original if a view has failed to load. Authored
              // side and rear façades must keep their own orientation.
              house.scale.set(!ownTexture&&angle%2?-scale:scale,scale);
              c.addChild(house);
              continue;
            }
            const localBase = hood === "plateau" ? 116 : hood === "sandaga" ? 76 : hood === "yoff" ? 70 : hood === "almadies" ? 92 : hood === "grand-theatre" ? 94 : 86;
            // Respect the authored small / medium / tall lot heights. A
            // single district minimum made every block the same height.
            const authoredHeight=prop.h??localBase;
            const height=Math.max(48,Math.round(authoredHeight*(hood==="plateau"?1.25:1.08))+((x*7+y*3)%3)*6);
            building(c,prop,height,color);
            const roofType = Math.abs((x * 13 + y * 7) % 4);
            if (roofType === 0) {
              // A light pergola breaks the skyline without another solid box.
              for (let slat=0;slat<3;slat++)
                box(c,x+.5+slat*.55,y+.6,w*.52,.12,height+19,["#d6b989","#8d6747","#ad8054"],height+13);
            } else if (roofType === 1) {
              box(c,x+w*.62,y+d*.18,Math.min(1,w*.22),Math.min(1,d*.22),height+18,["#343d3b","#202827","#2b3331"],height);
            } else if (roofType === 2 && w>=5 && d>=4) {
              box(c,x+w*.52,y+d*.24,w*.32,d*.36,height+24,["#e2d5b9",shade(color,.78),shade(color,.92)],height+8);
            }
            if (hood === "plateau" && w >= 4 && d >= 4 && roofType === 3)
              box(c,x+.7,y+.7,w-1.4,d-1.4,height+26,["#d6deda","#668c93","#466a74"],height+11);
          }
          else if (prop.kind === "kiosk" || prop.kind === "vendor") {
            const c=new Container(),p=project({x:x+.5,y:y+.5},angle),accent=prop.color??"#2d8a6e";
            c.zIndex=p.y+18;objects.addChild(c);
            const vendorArt=prop.label==="TISSUS"?"fabric-table":prop.label==="FRUITS"?"produce-table":
              prop.label==="ÉPICES"?"spice-table":"mango-table";
            const spriteArt=prop.kind==="kiosk"?streetTextures["street-kiosk"]:
              districtAt(prop).id==="sandaga"?streetTextures[vendorArt]:undefined;
            if(spriteArt){
              const sprite=new Sprite(spriteArt);
              sprite.anchor.set(.5,.96);
              sprite.position.set(p.x,p.y);
              sprite.width=prop.kind==="kiosk"?78:76;
              sprite.height=prop.kind==="kiosk"?86:53;
              c.addChild(sprite);
              label(c,prop.label??(prop.kind==="kiosk"?"KIOSQUE":"MARCHAND"),p.x,p.y-56,6,"#fff8de");
              continue;
            }
            if(prop.kind==="kiosk"){
              box(c,x+.08,y+.08,.84,.84,30,[accent,shade(accent,.65),shade(accent,.82)]);
              box(c,x-.04,y-.04,1.08,1.08,36,["#f0d17b","#bd9140","#d8aa50"],30);
              label(c,prop.label??"KIOSQUE",p.x,p.y-25,6,"#fff8de");
            }else{
              box(c,x+.1,y+.12,.8,.7,9,["#a87949","#704828","#8b5d36"]);
              for(let i=0;i<5;i++){const q=project({x:x+.2+(i%3)*.22,y:y+.25+Math.floor(i/3)*.22},angle);c.addChild(new Graphics().circle(q.x,q.y-12,4).fill(i%2?"#f0b52f":"#68a64b"));}
              box(c,x-.06,y-.05,1.12,1.08,34,[accent,shade(accent,.7),shade(accent,.86)],28);
              label(c,prop.label??"MARCHAND",p.x,p.y-25,6,"#fff8de");
            }
          }
          else if (prop.kind === "lamp") {
            const c=new Container(),p=project({x:x+.5,y:y+.5},angle),g=new Graphics();c.zIndex=p.y+50;objects.addChild(c);c.addChild(g);
            g.ellipse(p.x,p.y+3,18,6).fill({color:"#29372e",alpha:.12});
            g.moveTo(p.x,p.y).lineTo(p.x,p.y-55).stroke({width:4,color:"#4a4c48"});
            g.circle(p.x,p.y-58,7).fill("#f3c968");
            animated.push(()=>{g.alpha=dayPhase(currentHour())==="night"?.98:.72});
          }
          else if (prop.kind === "stall") {
            const marketName = color === "#d14e3b" ? "fabric-table" :
              color === "#e8a72f" ? "spice-table" :
              color === "#2d8a6e" ? "produce-table" : "mango-table";
            const marketTexture = streetTextures[marketName];
            if (marketTexture) {
              const c = new Container(), p = project({ x: x + .5, y: y + .5 }, angle);
              c.zIndex = p.y + 18; objects.addChild(c);
              const market = new Sprite(marketTexture);
              market.anchor.set(.5, .96); market.position.set(p.x, p.y);
              market.width = 72; market.height = 55;
              c.addChild(market);
              continue;
            }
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
            // Tapered painted pirogue: pointed bow, dark hull, wooden thwarts
            // and a little paddle. Its world-space points rotate with camera.
            const c = new Container(),
              seed = x + y * 0.7;
            c.zIndex = project({ x: x + w / 2, y: y + d / 2 }, angle).y;
            objects.addChild(c);
            const hull = new Graphics();
            c.addChild(hull);
            const outline = [
              {x:x+.12,y:y+.18},{x:x+w-.12,y:y+.18},
              {x:x+w-.03,y:y+d*.43},{x:x+w*.83,y:y+d*.76},
              {x:x+w*.5,y:y+d+.15},{x:x+w*.17,y:y+d*.76},
              {x:x+.03,y:y+d*.43},
            ].map(point=>project(point,angle));
            const underside=outline.map(point=>({x:point.x,y:point.y+9}));
            poly(hull,underside,"#604335");
            poly(hull,outline,color);
            hull.poly(outline.flatMap(point=>[point.x,point.y]))
              .stroke({color:"#f4d69b",width:3});
            for (const at of [.31,.57,.75]) {
              const left=project({x:x+.19,y:y+d*at},angle);
              const right=project({x:x+w-.19,y:y+d*at},angle);
              hull.moveTo(left.x,left.y).lineTo(right.x,right.y)
                .stroke({color:at===.57?"#f1bc54":"#f4dfbd",width:4});
            }
            const paddleA=project({x:x+w+.08,y:y+d*.35},angle);
            const paddleB=project({x:x+w+.55,y:y+d*.8},angle);
            hull.moveTo(paddleA.x,paddleA.y-5).lineTo(paddleB.x,paddleB.y+4)
              .stroke({color:"#785135",width:3});
            hull.ellipse(paddleB.x,paddleB.y+4,8,3).fill("#b4804e");
            animated.push((t) => {
              c.y = Math.sin(t * 1.6 + seed) * 2.5;
              c.x = Math.sin(t * 0.8 + seed) * 0.8;
            });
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
          } else if (prop.kind === "renaissance") {
            // A compact, original silhouette inspired by Dakar's landmark:
            // stepped Mamelles hill, copper pedestal and a family reaching
            // toward the city. It is vector geometry, so it stays crisp at
            // every camera angle without shipping a heavy art asset.
            const c = new Container(), center = project({ x: x + w / 2, y: y + d / 2 }, angle);
            c.zIndex = center.y + 38;
            objects.addChild(c);
            trackBuilding(c,prop);
            box(c, x - .8, y - .5, w + 1.6, d + 1, 7, ["#d9c9a5", "#a99a7c", "#c0af8d"]);
            box(c, x - .45, y - .2, w + .9, d + .4, 15, ["#eee0bd", "#b9aa8b", "#d0bea0"], 7);
            box(c, x, y, w, d, 29, ["#c5b18b", "#8d8067", "#aa9878"], 15);
            const bronze = prop.color ?? "#996438", dark = shade(bronze, .66), light = "#bd8750";
            box(c, x + .55, y + .7, w - 1.1, d - 1.4, 43, [light, dark, bronze], 29);
            const statue = new Graphics();
            statue.zIndex = center.y + 40;
            c.addChild(statue);
            const baseY = center.y - 43;
            // Adult figure leaning into the future.
            statue
              .moveTo(center.x - 8, baseY).lineTo(center.x - 13, baseY - 43)
              .moveTo(center.x + 5, baseY).lineTo(center.x + 1, baseY - 43)
              .stroke({ width: 11, color: dark, cap: "round" })
              .moveTo(center.x - 7, baseY - 40).lineTo(center.x - 2, baseY - 91)
              .stroke({ width: 19, color: bronze, cap: "round" })
              .circle(center.x - 3, baseY - 105, 11).fill(light)
              .moveTo(center.x - 4, baseY - 76).lineTo(center.x - 44, baseY - 92)
              .moveTo(center.x - 4, baseY - 76).lineTo(center.x + 31, baseY - 101)
              .stroke({ width: 10, color: bronze, cap: "round" });
            // Second adult, flowing stance.
            statue
              .moveTo(center.x + 21, baseY).lineTo(center.x + 17, baseY - 32)
              .moveTo(center.x + 31, baseY).lineTo(center.x + 28, baseY - 32)
              .stroke({ width: 8, color: dark, cap: "round" })
              .moveTo(center.x + 23, baseY - 29).lineTo(center.x + 20, baseY - 70)
              .stroke({ width: 15, color: bronze, cap: "round" })
              .circle(center.x + 19, baseY - 80, 8).fill(light)
              .moveTo(center.x + 20, baseY - 59).lineTo(center.x + 2, baseY - 75)
              .stroke({ width: 7, color: bronze, cap: "round" });
            // Child raised above the outstretched arm.
            statue
              .moveTo(center.x + 29, baseY - 103).lineTo(center.x + 39, baseY - 126)
              .stroke({ width: 8, color: bronze, cap: "round" })
              .circle(center.x + 42, baseY - 137, 7).fill(light)
              .moveTo(center.x + 39, baseY - 124).lineTo(center.x + 55, baseY - 137)
              .moveTo(center.x + 39, baseY - 124).lineTo(center.x + 31, baseY - 141)
              .stroke({ width: 5, color: light, cap: "round" });
            const plaque = label(c, "RENAISSANCE", center.x, baseY - 15, 8, "#f3dfad");
            plaque.rotation = 0;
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
            trackBuilding(c,prop);
            building(c, prop, prop.h ?? 110, color);
          }
        }
        for (const place of places()) {
          if(place.kind !== "activity" && place.kind !== "landmark") {
            const districtStyle=districtAt(place);
            // A paved apron visually separates each building from its street.
            for(let lx=Math.floor(place.x)-1;lx<place.x+place.w+1;lx++)
              for(let ly=Math.floor(place.y)-1;ly<place.y+place.d+2;ly++) {
                if(lx<0||ly<0||lx>=CITY_W||ly>=CITY_H||isWater(lx,ly)||isBeach(lx,ly)||city.road[ly*CITY_W+lx]||!canWalk(city,lx,ly))continue;
                const planted=(lx<place.x||lx>=place.x+place.w)&&ly<place.y+place.d && districtStyle.id!=="sandaga";
                floor(chunkAt(lx,ly),lx,ly,1,1,planted?"#a1aa78":districtStyle.id==="plateau"?"#c9c7ba":"#e2cfac");
                if(planted){
                  for(let blade=0;blade<3;blade++)floor(chunkAt(lx,ly),lx+.15+blade*.23,ly+.18+(blade%2)*.31,.035,.19,"#7d915d");
                } else {
                  floor(chunkAt(lx,ly),lx+.03,ly+.03,.94,.02,"#c4b99f");
                }
              }
          }
          const c = new Container(),
            p = project(
              { x: place.x + place.w / 2, y: place.y + place.d / 2 },
              angle,
            );
          const neighborhoodStyle=districtAt(place).id;
          const districtHeight=neighborhoodStyle === "plateau" ? 126 : neighborhoodStyle === "sandaga" ? 90 : neighborhoodStyle === "almadies" ? 104 : neighborhoodStyle === "yoff" ? 80 : 96;
          const heightAccent=Math.abs(Math.round(place.x*5+place.y*3+place.w))%3;
          const h = place.h ?? (place.kind === "home" ? 96 : districtHeight+heightAccent*12);
          c.zIndex = p.y + 25;
          objects.addChild(c);
          if (place.kind === "activity") {
            // Solid park tables are destinations just like shops, but their
            // top is the interface: tapping walks the player to a seat.
            box(c, place.x + .15, place.y + .15, place.w - .3, place.d - .3, 23,
              ["#b67c48", "#70462d", "#8b5937"]);
            const boardSize = place.id === "park-dama" ? 8 : 6;
            for (let bx = 0; bx < boardSize; bx++)
              for (let by = 0; by < boardSize; by++) {
                const inset = .38, cell = (place.w - inset * 2) / boardSize;
                const boardColor = place.id === "park-dama"
                  ? ((bx + by) % 2 ? "#5d3b2c" : "#f0d8a8")
                  : ["#d85445", "#408b5c", "#e3ad37", "#477bb6"][(bx < boardSize / 2 ? 0 : 1) + (by < boardSize / 2 ? 0 : 2)];
                box(c, place.x + inset + bx * cell, place.y + inset + by * cell,
                  cell, cell, 25, [boardColor, shade(boardColor, .78), shade(boardColor, .9)], 23);
              }
            // Four low stools make the table read as a social activity from
            // any of the four rotatable camera angles.
            for (const seat of [
              { x: place.x - .45, y: place.y + .65 }, { x: place.x + place.w + .05, y: place.y + .65 },
              { x: place.x + .65, y: place.y - .45 }, { x: place.x + .65, y: place.y + place.d + .05 },
            ]) box(c, seat.x, seat.y, .7, .7, 12, ["#d7b16d", "#765034", "#95663f"]);
            label(c, place.id === "park-dama" ? "DAMA · 2" : "LUDO · 2–4", p.x, p.y - 48, 11, "#4e3728");
            c.eventMode = "static";
            c.cursor = "pointer";
            c.on("pointertap", () => goTo(place));
            continue;
          }
          trackBuilding(c,place);
          const angleView = angle as 0 | 1 | 2 | 3;
          const destinationName = place.id === "palais-presidentiel" ? "palais" :
            place.id === "arene-yoff" ? "arene-yoff" :
            place.id === "dibiterie" ? "dibiterie" : place.id;
          const placeTextures = place.kind === "home" ? undefined :
            destinationTextures[destinationName] ?? landmarkTextures[place.id];
          const ownTexture = placeTextures?.[angleView];
          const landmarkTexture = ownTexture ?? placeTextures?.[0];
          if (landmarkTexture) {
            // A genuinely authored camera view wins; missing views use the
            // original camera-facing art so a failed download never drops the
            // building back to a plain procedural block.
            const art = destinationArt[destinationName] ?? landmarkArt[place.id];
            const view = ownTexture && angleView !== 0 ? art.views?.[angleView] ?? art : art;
            const landmark = new Sprite(landmarkTexture);
            const foot = project({x:place.x+place.w/2,y:place.y+place.d/2},angle);
            landmark.anchor.set(view.baseX,view.baseY);
            landmark.position.set(foot.x,foot.y);
            const scale=(place.w+place.d)*32*art.coverage/landmarkTexture.width;
            landmark.scale.set(ownTexture || angle%2===0 ? scale : -scale,scale);
            c.addChild(landmark);
          } else building(c, place, h, place.color);
          // Landmark/shop silhouettes are authored on top of the shared shell
          // so important destinations no longer resemble ordinary blocks.
          if(place.id==="cafe" && !landmarkTexture){
            box(c,place.x+.35,place.y+.35,place.w-.7,place.d-.7,h+18,["#465648","#2d3931","#39483d"],h+8);
            const rail=new Graphics();c.addChild(rail);
            const a=project({x:place.x+.3,y:place.y+place.d+.04},angle),b=project({x:place.x+place.w-.3,y:place.y+place.d+.04},angle);
            rail.moveTo(a.x,a.y-h-2).lineTo(b.x,b.y-h-2).moveTo(a.x,a.y-h-15).lineTo(b.x,b.y-h-15).stroke({color:"#9b6a3d",width:3});
            for(let n=0;n<6;n++){const t=n/5,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;rail.moveTo(x,y-h-2).lineTo(x,y-h-15).stroke({color:"#9b6a3d",width:1.5});}
          }else if(place.id==="fashion" && !landmarkTexture){
            box(c,place.x+.2,place.y+place.d+.02,place.w-.4,.22,58,["#9dd0d0","#4e7780","#75a7aa"],12);
            box(c,place.x+.25,place.y+.25,place.w-.5,place.d-.5,h+16,["#ede4cf",shade(place.color,.72),shade(place.color,.9)],h+7);
          }else if(place.id==="tour-diallo" && !landmarkTexture){
            box(c,place.x+.45,place.y+.45,place.w-.9,place.d-.9,h+28,["#dde1dd","#526b7b","#718794"],h+12);
            box(c,place.x+place.w*.28,place.y+place.d*.28,place.w*.44,place.d*.44,h+43,["#c5d0cf","#405a69","#617985"],h+28);
          }else if(place.id==="palais-presidentiel" && !landmarkTexture){
            for(let n=0;n<5;n++)box(c,place.x+.65+n*(place.w-1.3)/4,place.y+place.d+.05,.18,.18,57,["#eee2c6","#a89576","#c7b596"],8);
            box(c,place.x+.25,place.y+place.d+.02,place.w-.5,.5,64,["#e9d9b8","#a58f70","#c4ad89"],57);
          }
          // A readable entrance reacts as the player approaches: warm interior
          // light appears first, then the door eases open. This provides a
          // seamless visual invitation without loading a second scene early.
          const entry=entrance(place),doorPoint=project({x:entry.x,y:entry.y},angle),doorFx=new Graphics();
          c.addChild(doorFx);
          let doorOpen=0;
          if (!landmarkTexture) animated.push(()=>{
            const near=!interior&&Math.hypot(position.current.x-entry.x,position.current.y-entry.y)<4.6;
            doorOpen+=(Number(near)-doorOpen)*.16;
            const glow=.12+doorOpen*.55,wing=13*(1-doorOpen);
            doorFx.clear().roundRect(doorPoint.x-13,doorPoint.y-43,26,42,2)
              .fill({color:"#ffd98c",alpha:glow}).stroke({color:"#ead1a3",width:2});
            doorFx.poly([doorPoint.x-12,doorPoint.y-41,doorPoint.x-12+wing,doorPoint.y-38,doorPoint.x-12+wing,doorPoint.y-3,doorPoint.x-12,doorPoint.y-1])
              .fill(shade(place.color,.55)).stroke({color:"#4e3d31",width:1.5});
            if(doorOpen>.15)doorFx.ellipse(doorPoint.x,doorPoint.y+1,18+doorOpen*10,5+doorOpen*2).fill({color:"#edbd62",alpha:doorOpen*.16});
          });
          if (place.kind !== "home" && place.kind !== "landmark" && !landmarkTexture)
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
          const placeLabel = label(c, place.name, p.x, p.y - h - 35, 13);
          worldLabels.push(placeLabel);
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
          for (const [x, y, palm] of d.trees)
            tree(x, y, palm, !palm && (d.id==="centre-ville"||d.id==="grand-theatre") && (x+y)%3===0);
          for (const [name, x, y] of d.labels) {
            const p = project({ x, y }, angle);
            const landmarkLabel = label(ground, name, p.x, p.y - 8, 12, "#706047");
            worldLabels.push(landmarkLabel);
          }
          // District name painted on the street by its main crossroads.
          const c = project({ x: d.spawn.x + 3, y: d.spawn.y + 3 }, angle);
          const districtLabel = label(ground, d.name.toUpperCase(), c.x, c.y, 20, "#5d503c");
          districtLabel.alpha = 0.55;
          worldLabels.push(districtLabel);
        }
        const details: Array<[StreetDetailKind,number,number,string?]> = [
          // Centre-ville: civic planting, café furniture and clean street furniture.
          ["planter",48,9],["planter",57,25],["cafe",50,10,"#bd6b4b"],["bollard",46,21,"#55715e"],["utility",68,27],["garden",41,18],["garden",66,18],["terrace",61,8,"#d68a57"],["shade",45,27,"#4f7d62"],["flower",63,28],["laundry",68,11],["ceramic",61,27],
          // Sandaga: dense, colourful goods spill onto the market edges.
          ["produce",7,62],["produce",20,66],["produce",29,60],["utility",32,52],["bollard",10,48,"#d2a32c"],["poster",31,66,"#2d8a6e"],["fabric",15,60],["fabric",28,51],["fabric",6,55],["produce",17,55],["shade",11,64,"#d35945"],["laundry",29,68],["news",23,52,"#e1a72e"],["flower",4,67],["mango-cart",12,60],["mango-cart",24,62],["tailor",27,53],
          // Plateau: restrained civic planters, security bollards and campaign posters.
          ["planter",49,54],["planter",65,53],["bollard",59,58,"#b99745"],["bollard",62,58,"#b99745"],["poster",68,51,"#386c58"],["utility",42,65],["guard",65,52,"#315645"],["guard",68,55,"#315645"],["garden",54,61],["news",47,62,"#3f6d72"],["shade",56,67,"#d5c39b"],["flower",69,63],
          // Almadies: terrace seating and palms along the ocean-facing streets.
          ["cafe",16,16,"#3f8792"],["cafe",29,22,"#d06b4d"],["planter",22,28],["bollard",17,20,"#e6b332"],["terrace",8,20,"#db8a4d"],["terrace",26,9,"#4a98a4"],["garden",6,27],["flower",30,27],["shade",13,22,"#3d8993"],["laundry",6,31],["ceramic",28,17],
          // Yoff: fish trays and working waterfront equipment.
          ["fish",88,9],["fish",96,24],["utility",83,29],["produce",78,20],["bollard",91,31,"#3b8191"],["net",86,18],["net",101,27],["fish",80,8],["rope",91,19],["rope",103,13],["laundry",77,31],["shade",98,31,"#418b91"],
          // Grand Théâtre: event posters and formal approach furniture.
          ["poster",84,50,"#955b88"],["poster",102,56,"#b86486"],["planter",82,62],["planter",102,61],["bollard",94,57,"#8c6b9c"],["drum",88,58],["drum",100,48],["garden",96,63],["shade",78,55,"#8f557e"],["news",104,64,"#a05c83"],["flower",76,66],["event-lights",89,62],["event-lights",99,54],
        ];
        for(const [kind,x,y,color] of details) streetDetail(kind,x,y,color);
        // Landscape pockets occupy unused block interiors, never entrances,
        // circulation corridors, shoreline or future home lots. Static ground
        // and a capped number of crowns keep the mobile scene economical.
        const reserved = DISTRICTS.flatMap(d => [...d.places, d.home, ...d.props]);
        const clearPocket = (x:number,y:number) => {
          for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++) {
            const nx=x+dx,ny=y+dy;
            if(!canWalk(city,nx,ny)||isBeach(nx,ny)||city.road[ny*CITY_W+nx]) return false;
          }
          return !reserved.some(r=>x>=r.x-2&&x<r.x+r.w+2&&y>=r.y-2&&y<r.y+r.d+3);
        };
        for(const d of DISTRICTS) {
          let planted = 0;
          const coastal=d.id==="almadies"||d.id==="yoff";
          for(let y=d.bounds.y+7;y<d.bounds.y+33;y+=4)
            for(let x=d.bounds.x+3;x<d.bounds.x+33;x+=4) {
              if(planted>=(coastal?3:7)||(x*11+y*7)%4===0||!clearPocket(x,y)||d.trees.some(([tx,ty])=>Math.hypot(tx-x,ty-y)<(coastal?6:4))) continue;
              planted++;
              const lawn=d.id==="yoff"?"#c8bc88":d.id==="sandaga"?"#baad7a":"#9da978";
              floor(chunkAt(x,y),x-.5,y-.5,2,2,lawn);
              tree(x+.5,y+.5,d.id==="almadies"||d.id==="yoff");
              if(planted%3===0) streetDetail("flower",x+1,y+.8,"#cc8555");
            }
          // A second, sparse planting rhythm sits one tile behind the curb.
          // This leaves the one-tile pavement free for pathfinding and people.
          let avenueTrees = 0;
          for(let y=d.bounds.y+4;y<d.bounds.y+33;y+=5)
            for(let x=d.bounds.x+4;x<d.bounds.x+33;x+=5) {
              if(avenueTrees>=(coastal?2:5)||(x*3+y*13)%3===0||!canWalk(city,x,y)||isBeach(x,y)||isSidewalk(city,x,y))continue;
              if(![[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>isSidewalk(city,x+dx,y+dy)))continue;
              if(reserved.some(r=>x>=r.x-1&&x<r.x+r.w+1&&y>=r.y-1&&y<r.y+r.d+2))continue;
              if(d.trees.some(([tx,ty])=>Math.hypot(tx-x,ty-y)<(coastal?6:4)))continue;
              avenueTrees++;
              floor(chunkAt(x,y),x+.08,y+.08,.84,.84,d.id==="plateau"?"#aab598":"#a7b17e");
              tree(x+.5,y+.5,d.id==="almadies"||d.id==="yoff"||d.id==="sandaga");
            }
        }
        // A small, capped traffic layer makes the connected city feel inhabited.
        // Cars use the same premium silhouettes as player-owned vehicles and
        // travel only on the seam boulevards, preserving all navigation tiles.
        const traffic: Array<[Point,Point,number,number]> = [
          [{x:2,y:35.55},{x:104,y:35.55},3,0],
          [{x:104,y:36.35},{x:3,y:36.35},4,.37],
          [{x:35.55,y:6},{x:35.55,y:69},5,.18],
          [{x:72.35,y:68},{x:72.35,y:6},1,.63],
        ];
        for(const [from,to,index,progress] of traffic){
          const g=new Graphics();g.tint=worldColor;objects.addChild(g);
          ambientCars.push({g,model:VEHICLES[index],from,to,progress,speed:.018+index*.002});
        }
        for (const stop of carRapideStops()) {
          // Keep the stop marker on a real walkable curb, never over the
          // arrival point or the player's head at the crossroads.
          const curb = [] as Point[];
          for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) {
            const x = Math.floor(stop.point.x) + dx, y = Math.floor(stop.point.y) + dy;
            if (x < 0 || y < 0 || x >= CITY_W || y >= CITY_H) continue;
            if (Math.hypot(x + .5 - stop.point.x, y + .5 - stop.point.y) < 1.7) continue;
            const candidate = { x: x + .5, y: y + .5 };
            const screenGap = Math.abs(project(candidate, angle).x - project(stop.point, angle).x);
            if (screenGap >= 92 && canWalk(city, x, y) && !city.road[y * CITY_W + x])
              curb.push(candidate);
          }
          curb.sort((a, b) => Math.hypot(a.x-stop.point.x, a.y-stop.point.y) -
            Math.hypot(b.x-stop.point.x, b.y-stop.point.y));
          const p = project(curb[0] ?? { x: stop.point.x + 2, y: stop.point.y }, angle),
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
        if (pinch)
          targetZoom = Math.max(
            0.72,
            Math.min(2, (targetZoom * distance) / pinch),
          );
        pinch = distance;
        dragged = true;
        return;
      }
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7)
        dragged = true;
      if (dragged) {
        manualCamera = true;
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
      targetZoom = wheelZoom(targetZoom, e.deltaY, e.deltaMode);
    };
    let playerActor: CharacterRig | null = null;
    const peerActors: Container[] = [];
    (async () => {
      try {
        const nav = navigator as Navigator & { deviceMemory?: number };
        const quality = renderQuality(el.clientWidth || innerWidth, devicePixelRatio, nav.hardwareConcurrency || 8, nav.deviceMemory || 8);
        const artUrl = (file: string) => `/art/${quality.label === "economy" ? "mobile/" : ""}${file}`;
        await app.init({
          resizeTo: el,
          background: "#ead8b8",
          antialias: quality.antialias,
          resolution: quality.resolution,
          autoDensity: true,
          preference: "webgl",
        });
        await Promise.all(Object.entries(landmarkArt).flatMap(([id, art]) =>
          ([0, 1, 2, 3] as const).flatMap((view) => {
            const file = view === 0 ? art.file : art.views?.[view]?.file;
            if (!file) return [];
            return [(async () => {
              try {
                (landmarkTextures[id] ??= {})[view] = await Assets.load(artUrl(file));
              } catch { /* The base art or procedural shell remains available. */ }
            })()];
          }),
        ));
        await Promise.all((Object.entries(districtArt) as [NeighborhoodId, LandmarkArt][]).flatMap(([id,art])=>
          ([0,1,2,3] as const).flatMap((view)=>{
            const file=view===0?art.file:art.views?.[view]?.file;
            if(!file) return [];
            return [(async()=>{
              try { (districtTextures[id]??={})[view]=await Assets.load(artUrl(file)); }
              catch { /* Base art or the procedural building remains available. */ }
            })()];
          }),
        ));
        await Promise.all((["palm", "baobab", "shade", "mango-table", "fabric-table", "produce-table", "spice-table", "street-kiosk"] as const).map(async (name) => {
          try { streetTextures[name] = await Assets.load(artUrl(`${name}-v1.webp`)); }
          catch { /* Existing vector props remain available if an image is absent. */ }
        }));
        await Promise.all(Object.entries(destinationArt).flatMap(([id, art]) =>
          ([0, 1, 2, 3] as const).flatMap((view) => {
            const file = view === 0 ? art.file : art.views?.[view]?.file;
            if (!file) return [];
            return [(async () => {
              try { (destinationTextures[id] ??= {})[view] = await Assets.load(artUrl(file)); }
              catch { /* The procedural destination remains available. */ }
            })()];
          }),
        ));
        if (disposed) {
          app.destroy(true, { children: true });
          return;
        }
        ready = true;
        el.appendChild(app.canvas);
        app.stage.addChild(world, atmosphere, edgeArrow);
        el.addEventListener("pointerdown", pointerDown);
        el.addEventListener("pointermove", pointerMove);
        el.addEventListener("pointerup", pointerUp);
        el.addEventListener("pointercancel", pointerUp);
        el.addEventListener("wheel", wheel, { passive: false });
        let oldInventory = "";
        app.ticker.maxFPS = quality.targetFps;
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
              }).slice(0, quality.residentBudget);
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
            manualCamera = false;
            follow = true;
            pan.x = pan.y = 0;
            const p = project(position.current, angle);
            camera.x = p.x;
            camera.y = p.y;
            targetZoom = state.zoom;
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
          // Every few seconds, let nearby idle residents form a real social
          // moment. They turn toward one another, talk, then resume walking.
          if (!interior && phase >= nextAmbientPair) {
            nextAmbientPair = phase + 5 + Math.random() * 6;
            const available = residents.filter((r) => !r.path.length && (!r.activityUntil || r.activityUntil <= phase));
            let pair: [typeof available[number], typeof available[number]] | null = null;
            let best = 6;
            for (let i=0;i<available.length;i++) for(let j=i+1;j<available.length;j++) {
              const d=Math.hypot(available[i].position.x-available[j].position.x,available[i].position.y-available[j].position.y);
              if(d<best){best=d;pair=[available[i],available[j]];}
            }
            // Some idle pedestrians become real customers: they walk to a
            // nearby seller, browse, receive a bag and then rejoin the city.
            const buyer=available.length&&sellers.length&&Math.random()<.42
              ? available[Math.floor(Math.random()*available.length)] : null;
            const seller=buyer?sellers.map((s)=>({s,d:Math.hypot(s.p.x-buyer.position.x,s.p.y-buyer.position.y)})).filter((x)=>x.d<15).sort((a,b)=>a.d-b.d)[0]?.s:null;
            if(buyer&&seller){
              const route=cityPath(city,buyer.position,seller.p);
              if(route.length){buyer.path=route;buyer.activity="browse";vendorVisits.set(buyer.name,{sellerId:seller.id,until:phase+18});}
            }else if(pair){
              const until=phase+3.5+Math.random()*3;
              pair[0].activity=pair[1].activity="chat";
              pair[0].activityUntil=pair[1].activityUntil=until;
              pair[0].facing={x:pair[1].position.x-pair[0].position.x,y:pair[1].position.y-pair[0].position.y};
              pair[1].facing={x:pair[0].position.x-pair[1].position.x,y:pair[0].position.y-pair[1].position.y};
              const lines=AMBIENT_LINES[districtAt(pair[0].position).id];
              ambientSay(pair[0],lines[Math.floor(Math.random()*lines.length)]);
            } else if(available.length) {
              const r=available[Math.floor(Math.random()*available.length)];
              const hood=districtAt(r.position).id,event=streetEvent(hood,currentHour());
              r.activity=event?.id==="fishing-return"?"fish"
                :event?.id==="theatre-crowd"?"watch"
                :event?.id==="cafe-evening"?"eat"
                :hood==="plateau"&&Math.random()<.28?"guard"
                :Math.random()<.48?"browse":"rest";
              r.activityUntil=phase+2.5+Math.random()*3;
              r.wait=(r.activityUntil-phase)+.5;
            }
          }
          for (const r of residents) {
            if (r.activityUntil && r.activityUntil > phase) {
              r.path=[];
              continue;
            }
            if (r.activityUntil && r.activityUntil <= phase) {
              r.activity="idle";
              r.activityUntil=undefined;
            }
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
              const visit=vendorVisits.get(r.name);
              if(visit){
                const seller=sellers.find((item)=>item.id===visit.sellerId);
                if(!seller||phase>visit.until){vendorVisits.delete(r.name);}
                else if(!r.path.length&&Math.hypot(r.position.x-seller.p.x,r.position.y-seller.p.y)<2.5){
                  r.activity="browse";r.activityUntil=phase+4.5;r.facing={x:seller.p.x-r.position.x,y:seller.p.y-r.position.y};r.wait=5;
                  vendorExchange(r,seller);vendorVisits.delete(r.name);
                }
              }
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
          if(!interior) for(const car of ambientCars){
            car.progress=(car.progress+dt*car.speed)%1;
            // Smooth ping-pong traffic avoids popping at boulevard ends.
            const u=.5-.5*Math.cos(car.progress*Math.PI*2),heading=car.progress<.5?{x:car.to.x-car.from.x,y:car.to.y-car.from.y}:{x:car.from.x-car.to.x,y:car.from.y-car.to.y};
            const p={x:car.from.x+(car.to.x-car.from.x)*u,y:car.from.y+(car.to.y-car.from.y)*u};
            const q=project(p,angle);car.g.visible=onScreen(q.x,q.y,120);
            if(car.g.visible){car.g.tint=worldColor;drawVehicle(car.g,"car",p,heading,car.model.id);}
          }
          lightClock += dt;
          if (lightClock >= 0.5) {
            lightClock = 0;
            const light = lighting(currentHour());
            // Indoors the lights are on: the room only dims a little.
            worldColor = worldTint(light, interior ? 0.35 : 1);
            lightLevel = interior ? 0 : light.lights;
            app.renderer.background.color = worldTint(light, 0.8);
            atmosphere.clear();
            if(!interior){
              const phaseNow=dayPhase(currentHour()),haze=phaseNow==="night"?0x29445f:phaseNow==="evening"?0xc96d47:phaseNow==="morning"?0xe8a45f:0xe8c990;
              // Layered translucent bands mimic warm aerial perspective.
              for(let band=0;band<5;band++) atmosphere.rect(0,band*app.screen.height*.055,app.screen.width,app.screen.height*.09).fill({color:haze,alpha:.045-band*.006});
              atmosphere.rect(0,0,app.screen.width,app.screen.height).stroke({color:phaseNow==="night"?0x14283a:0x7a4e2c,width:22,alpha:.08});
            }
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
              desiredSpeed = path.length === 1 ? Math.min(WALK_SPEED, Math.max(.65, Math.sqrt(2 * 12 * d))) : WALK_SPEED,
              step = dt * (walkingSpeed += (desiredSpeed - walkingSpeed) * damping(12, dt));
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
          if (!walking) walkingSpeed = 0;
          const p = project(position.current, angle);
          const socialPeer = state.socialPeerId
            ? state.peers.find((peer) => peer.id === state.socialPeerId) ?? null
            : null;
          if (follow && !manualCamera) {
            // Keep both people comfortably framed without overriding the
            // zoom level chosen by the player.
            const peerPoint = socialPeer
              ? project({ x: socialPeer.position_x, y: socialPeer.position_z }, angle)
              : null;
            const selectedStop=shopInterior&&state.shopSelection
              ? venue(state.shopKind).stops[state.shopSelection] : null;
            const stopPoint=selectedStop?project(selectedStop,angle):null;
            const cameraTarget = peerPoint
              ? { x: (p.x + peerPoint.x) / 2, y: (p.y + peerPoint.y) / 2 - 20 }
              : stopPoint
                ? {x:(p.x+stopPoint.x)/2,y:(p.y+stopPoint.y)/2-16}
              : p;
            const blend = damping(peerPoint ? 4.6 : 7, dt);
            camera.x += (cameraTarget.x - camera.x) * blend;
            camera.y += (cameraTarget.y - camera.y) * blend;
            pan.x = pan.y = 0;
          }
          // Ease between framing states rather than snapping. This keeps
          // wheel, pinch and button zoom equally responsive and physical.
          zoom += (targetZoom - zoom) * damping(12, dt);
          world.scale.set(zoom);
          // At navigation zoom, remove the cloud of labels and let the map
          // read through silhouettes. Names return at playable street zoom.
          for (const item of worldLabels) item.visible = zoom >= .92;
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
          for(let i=exchanges.length-1;i>=0;i--){
            const e=exchanges[i];e.age+=dt;
            const u=Math.min(1,e.age/1.35),ease=1-Math.pow(1-u,3),a=project(e.from,angle),b=project(e.to,angle);
            e.view.position.set(a.x+(b.x-a.x)*ease,a.y+(b.y-a.y)*ease-72-Math.sin(u*Math.PI)*28);
            e.view.alpha=u<.82?1:Math.max(0,(1-u)/.18);
            e.view.scale.set(.88+Math.sin(u*Math.PI)*.18);
            if(u>=1){e.view.destroy({children:true});exchanges.splice(i,1);}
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
            const lot = buildingLots.get(building);
            const nearLot = !lot || Math.hypot(
              Math.max(lot.x - position.current.x, 0, position.current.x - lot.x - lot.w),
              Math.max(lot.y - position.current.y, 0, position.current.y - lot.y - lot.d),
            ) < 2.5;
            // Generated cutouts have transparent padding; fading on their
            // entire bounds made nearby homes look permanently ghosted when
            // the avatar merely stood beside a façade.
            const sideInset = (b.maxX - b.minX) * .24;
            const obscures =
              nearLot &&
              building.zIndex > p.y &&
              p.y < (buildingFrontY.get(building) ?? Infinity) - 8 &&
              p.x > b.minX + sideInset &&
              p.x < b.maxX - sideInset &&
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
            const activeDecor=state.activeFurniture
              ? state.layout.find((item)=>item.id===state.activeFurniture)
              : undefined;
            const seatRect = seat ? footprint(seat) : null;
            const activeRect=activeDecor?footprint(activeDecor):null;
            const visualPosition =
              shopInterior && state.shopKind === "cafe" && state.activeFurniture === "cafe-counter"
                ? { x: 6.75, y: 1.25 }
              : interior && state.pose === "sit" && seatRect
                ? {
                    x: seatRect.x + seatRect.w / 2,
                    y: seatRect.y + seatRect.d / 2,
                  }
                : interior && state.pose === "sleep" && activeRect
                  ? {x:activeRect.x+activeRect.w/2,y:activeRect.y+activeRect.d/2}
                : interior && state.pose === "sleep"
                  ? { x: 1.4, y: 2.7 }
                : interior && state.pose === "sit" && activeRect
                  ? {x:activeRect.x+activeRect.w/2,y:activeRect.y+activeRect.d/2}
                  : interior && state.pose === "wash"
                    ? { x: 1.5, y: 8.3 }
                    : position.current;
            const playerLook = socialPeer
              ? { x: socialPeer.position_x - position.current.x, y: socialPeer.position_z - position.current.y }
              : facing;
            const managerStops=["awa","ndeye","marieme","moussa","fatou","mbaye","diallo","coumba","mamadou"];
            const talkingToStaff=shopInterior&&!!state.shopSelection&&managerStops.includes(state.shopSelection);
            const usingWorkstation=shopInterior&&!!state.shopSelection&&!talkingToStaff&&state.shopSelection!=="exit";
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
                : playerLook,
              socialPeer||talkingToStaff ? "talk" : phase < playerWaveUntil ? "wave" : usingWorkstation&&state.disabled ? "phone" : idleGesture(idleTime),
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
            const nearby = !interior ? nearestContext(places(), position.current) : null;
            const contextId = nearby ? `${nearby.placeId}:${Math.round(nearby.distance)}` : "";
            if(contextId!==lastContextId){lastContextId=contextId;state.onContext(nearby);}
            playerActor.visible = !(ride && ride.stage === "aboard");
            for (const r of residents) {
              // Only on-screen residents are drawn; the rest of the city keeps
              // strolling unseen.
              const q = project(r.position, angle);
              const phaseNow=dayPhase(currentHour());
              const hoodNow=districtAt(r.position).id;
              const happening=streetEvent(hoodNow,currentHour());
              const stable=[...r.name].reduce((sum,ch)=>sum+ch.charCodeAt(0),0)%100;
              const basePopulation = phaseNow === "night"
                ? (hoodNow === "grand-theatre" ? 78 : hoodNow === "almadies" ? 66 : 52)
                : phaseNow === "morning"
                  ? (hoodNow === "sandaga" || hoodNow === "yoff" ? 96 : 78)
                  : hoodNow === "sandaga" || hoodNow === "centre-ville" ? 96 : 86;
              const population=Math.min(100,Math.round(basePopulation*(happening?.crowd??1)));
              const near = !interior && stable < population && onScreen(q.x, q.y, 120);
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
                r.path.length ? "walk" : r.activity === "rest" || r.activity === "watch" ? "sit" : r.activity === "eat" ? "dine" : "idle",
                false,
                waving
                  ? { x: position.current.x - r.position.x, y: position.current.y - r.position.y }
                  : r.facing,
                waving ? "wave" : r.activity === "chat" ? "talk" : r.activity === "browse" ? "phone" : "none",
              );
            }
            for (let sellerIndex=0;sellerIndex<sellers.length;sellerIndex++) {
              const sl=sellers[sellerIndex];
              if (!sl.rig.visible) continue;
              const wave = npcWaves.get(sl.id);
              const waving = !!wave && phase >= wave.start && phase < wave.end;
              const customer=residents.find((r)=>r.activity==="browse"&&Math.hypot(r.position.x-sl.p.x,r.position.y-sl.p.y)<3);
              const serving=!waving && (!!customer||Math.sin(phase*.72+sellerIndex*1.9)>.68);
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
                  : customer ? {x:customer.position.x-sl.p.x,y:customer.position.y-sl.p.y} : { x: 0, y: 1 },
                waving ? "wave" : serving ? "talk" : "none",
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
                    if (peer.id === state.socialPeerId)
                      actor.update(
                        { x: peer.position_x, y: peer.position_z }, angle,
                        {
                          skinTone: peer.skin_tone, hairStyle: peer.hair_style,
                          hairColor: peer.hair_color, eyeShape: peer.eye_shape,
                          height: peer.height, outfit: peer.outfit,
                          outfitColor: peer.outfit_color,
                        },
                        peer.username, phase, "idle", false,
                        { x: position.current.x - peer.position_x, y: position.current.y - peer.position_z },
                        "talk",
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
            socialFx.visible = !!socialPeer;
            if (socialPeer) {
              const a = project(position.current, angle),
                b = project({ x: socialPeer.position_x, y: socialPeer.position_z }, angle);
              socialFx.position.set((a.x + b.x) / 2, Math.min(a.y, b.y) - 132);
              const bw = socialBubble.width + 24;
              socialBubbleBg.clear().roundRect(-bw / 2, -17, bw, 31, 15)
                .fill({ color: "#fff8e7", alpha: .96 })
                .stroke({ color: "#d8b880", width: 1.5 })
                .poly([-5, 14, 6, 14, 0, 22]).fill("#fff8e7");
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
