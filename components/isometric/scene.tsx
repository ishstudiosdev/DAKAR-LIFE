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
  WORLD_SIZE,
  project,
  unproject,
  findPath,
  entrance,
  neighborhood,
  placesIn,
  outdoorObstacles,
  type Footprint,
  type NeighborhoodId,
  type Point,
  type Place,
} from "@/lib/isometric-world";
import type { Player } from "../game-provider";
import type { OnlinePlayer } from "@/lib/multiplayer";
import { CharacterRig, type CharacterPose } from "./character-rig";
import { HOME_OBJECTS, homeObject, type HomeObject } from "@/lib/home-objects";
import {
  SHOP_DISPLAYS,
  SHOP_OBSTACLES,
  SHOP_SPAWN,
  SHOP_STOPS,
} from "@/lib/furniture-shop";
import {
  roomFloorArt,
  wallArt,
  contactShadow,
  bedLinen,
  sofaTextiles,
  tableFinish,
} from "./home-art";

/** Darkens a #rrggbb colour for the shaded side of a box. */
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * f));
  return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
}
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
  /** Outdoor map currently shown. */
  hood: NeighborhoodId;
  /** Neighborhood holding the player's home building. */
  homeHood: NeighborhoodId;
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
      hoodId = "",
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
    let previousEditing = false;
    const preview = new Graphics();
    preview.eventMode = "none";
    world.addChild(preview);
    const obstacles = () => current.current.layout.map(footprint);
    const places = () =>
      placesIn(current.current.hood, current.current.homeHood);
    const outdoor = () =>
      outdoorObstacles(current.current.hood, current.current.homeHood);
    let pendingHome: HomeObject | null = null;
    let pendingDecor: { item: FurniturePlacement; look: Point } | null = null;
    const decorViews: { item: FurniturePlacement; view: Container }[] = [];
    const furniture: { object: HomeObject; view: Container }[] = [];
    const shopViews: { id: string; view: Container }[] = [];
    let pendingShop: string | null = null;
    const camera = { x: 0, y: 0 },
      pan = { x: 0, y: 0 };
    const skin = () => current.current.player.skinTone;
    const poly = (g: Graphics, pts: Point[], color: string, alpha = 1) =>
      g.poly(pts.flatMap((p) => [p.x, p.y])).fill({ color, alpha });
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
      const points = [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + d },
        { x, y: y + d },
      ].map((p) => project(p, angle));
      if (parent === objects)
        g.zIndex = project({ x: x + w / 2, y: y + d / 2 }, angle).y;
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
    function tree(x: number, y: number, palm = false) {
      const c = new Container(),
        p = project({ x, y }, angle);
      c.zIndex = p.y;
      objects.addChild(c);
      const g = new Graphics();
      c.addChild(g);
      g.ellipse(p.x + 18, p.y + 7, 28, 9).fill({
        color: "#243e28",
        alpha: 0.15,
      });
      g.moveTo(p.x, p.y)
        .lineTo(p.x - 3, p.y - 57)
        .stroke({ width: 6, color: "#a07945" });
      if (palm)
        for (let i = 0; i < 7; i++) {
          const a = (i * Math.PI * 2) / 7;
          g.moveTo(p.x - 3, p.y - 57)
            .quadraticCurveTo(
              p.x + Math.cos(a) * 24,
              p.y - 82 + Math.sin(a) * 8,
              p.x + Math.cos(a) * 42,
              p.y - 46 + Math.sin(a) * 15,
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
          g.circle(p.x + dx, p.y + dy, r).fill(col);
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
        }
      }
    }
    function person(
      p: Point,
      color: string,
      tone: string,
      name: string,
      moving: boolean,
      selected = false,
      hair = "#2d201e",
    ) {
      const rig = new CharacterRig();
      objects.addChild(rig);
      rig.update(
        p,
        angle,
        {
          skinTone: tone,
          outfitColor: color,
          hairColor: hair,
          hairStyle: "short",
        },
        name,
        phase,
        moving ? "walk" : "idle",
        selected,
      );
      return rig;
    }
    function rebuild() {
      shopViews.length = 0;
      furniture.length = 0;
      decorViews.length = 0;
      buildings.length = 0;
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
        for (let x = 0; x < 10; x++)
          for (let y = 0; y < 10; y++)
            floor(
              g,
              x,
              y,
              1,
              1,
              ["#d8bb90", "#dfc49b", "#ddbf96", "#d4b48a"][(x * 3 + y * 7) % 4],
            );
        roomFloorArt(ground, angle);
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
          box(ground, w.x, w.y, w.w, w.d, 100, [
            "#eee2c5",
            "#e1d2af",
            "#c6b696",
          ]);
          wallArt(ground, angle, w);
        });
        for (const rect of shopInterior
          ? SHOP_OBSTACLES
          : [
              { x: 0.4, y: 0.5, w: 2, d: 3 },
              { x: 7.5, y: 0.5, w: 1.5, d: 1.7 },
              ...current.current.layout.map(footprint),
            ])
          contactShadow(ground, angle, rect);
        if (shopInterior) {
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
            "#bc8552",
            "#805034",
            "Moussa · vendeur",
            false,
          );
          for (const [id, p, text] of [
            ["moussa", { x: 5, y: 2 }, "Moussa · Catalogue"],
            ["exit", SHOP_STOPS.exit, "Sortie →"],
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
            furniture.push({ object, view });
          }
        }
        for (const item of shopInterior
          ? SHOP_DISPLAYS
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
          shopInterior ? "MAISON & TERANGA" : "CHEZ TOI",
          roomTop.x,
          roomTop.y - 115,
          16,
        );
      } else {
        const hood = neighborhood(current.current.hood);
        const within = (r: Footprint, x: number, y: number) =>
          x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.d;
        for (let x = 0; x < WORLD_SIZE; x++)
          for (let y = 0; y < WORLD_SIZE; y++) {
            const water = hood.water.some((r) => within(r, x, y));
            const road =
              !water &&
              hood.roads.some((r) => {
                const v = r.axis === "x" ? x : y;
                return v >= r.at && v <= r.at + 1;
              });
            // Later zones are drawn on top of earlier ones (e.g. park paths).
            const zone = [...hood.zones].reverse().find((z) => within(z, x, y));
            const alt = (x + y) % 3 === 0 ? 1 : 0;
            floor(
              g,
              x,
              y,
              1,
              1,
              water
                ? (x + y) % 2
                  ? "#5fa8c4"
                  : "#69b1cb"
                : road
                  ? hood.road
                  : zone
                    ? zone.colors[alt]
                    : hood.ground[alt],
            );
            if (road && (x + y) % 3 === 0)
              floor(g, x + 0.45, y + 0.45, 0.12, 0.3, "#e6d7b5");
            if (water && (x * 7 + y * 3) % 5 === 0)
              floor(g, x + 0.2, y + 0.45, 0.55, 0.08, "#d8eef2");
          }
        for (const prop of hood.props) {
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
          } else if (prop.kind === "boat") {
            box(objects, x + 0.1, y, w - 0.2, d, 12, [
              "#6b4a2e",
              color,
              shade(color, 0.8),
            ]);
            box(
              objects,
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
            const npc = person(
              { x: e.x + 1, y: e.y },
              place.color,
              "#8b5136",
              place.seller + " · vendeur",
              false,
            );
            npc.eventMode = "static";
            npc.cursor = "pointer";
            npc.on("pointertap", () => goTo(place));
          }
        }
        for (const [x, y, palm] of hood.trees) tree(x, y, palm);
        for (const [name, x, y] of hood.labels) {
          const p = project({ x, y }, angle);
          label(ground, name, p.x, p.y - 8, 12, "#706047");
        }
      }
    }
    function goTo(place: Place) {
      if (current.current.disabled || interior) return;
      const next = findPath(
        position.current,
        entrance(place),
        false,
        outdoor(),
      );
      path = next;
      pending = place;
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
    function goShop(id: string) {
      const stand = SHOP_STOPS[id];
      if (!shopInterior || !stand || current.current.disabled) return;
      pendingHome = null;
      pendingDecor = null;
      pending = null;
      pendingShop = null;
      path = findPath(position.current, stand, "shop", SHOP_OBSTACLES);
      follow = true;
      if (path.length) pendingShop = id;
      else if (
        Math.hypot(position.current.x - stand.x, position.current.y - stand.y) <
        0.6
      )
        current.current.onShopArrive(id);
      else current.current.onBlocked();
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
      if (!dragged && !current.current.disabled) {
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
          const next = findPath(
            position.current,
            target,
            shopInterior ? "shop" : !!interior,
            shopInterior ? SHOP_OBSTACLES : interior ? obstacles() : outdoor(),
          );
          if (next.length) {
            path = next;
            pending = null;
            pendingHome = null;
            pendingDecor = null;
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
        app.stage.addChild(world);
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
            state.activeFurniture;
          if (state.editing !== previousEditing) {
            path = [];
            pending = null;
            pendingHome = null;
            previousEditing = state.editing;
            pendingDecor = null;
          }
          if (
            interior !== (state.inside || state.shop) ||
            shopInterior !== state.shop ||
            // Fast travel swaps the outdoor map without entering a building.
            (!(state.inside || state.shop) && hoodId !== state.hood)
          ) {
            hoodId = state.hood;
            interior = state.inside || state.shop;
            shopInterior = state.shop;
            angle = -1;
            position.current = shopInterior
              ? { ...SHOP_SPAWN }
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
            }
          }
          if (path.length && !state.disabled) {
            const t = path[0],
              p = position.current,
              dx = t.x - p.x,
              dy = t.y - p.y,
              d = Math.hypot(dx, dy),
              step = dt * 3.5;
            facing = { x: dx, y: dy };
            if (d <= step) {
              position.current = { ...t };
              path.shift();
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
          for (const building of buildings) {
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
              objects.addChild(playerActor);
            }
            const seat =
              state.activeFurniture === "iso-sofa"
                ? state.layout.find((item) => item.id === "iso-sofa")
                : undefined;
            const seatRect = seat ? footprint(seat) : null;
            const visualPosition =
              interior && state.pose === "sit" && seatRect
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
            );
            if (seat && state.pose === "sit") {
              playerActor.zIndex += 40;
              playerActor.y -= 28;
            }
            state.onPosition(position.current);
            peerActors.splice(0).forEach((p) => p.destroy({ children: true }));
            if (!interior || shopInterior)
              for (const peer of state.peers) {
                if (
                  peer.position_x >= 0 &&
                  peer.position_x < WORLD_SIZE &&
                  peer.position_z >= 0 &&
                  peer.position_z < WORLD_SIZE
                )
                  peerActors.push(
                    person(
                      { x: peer.position_x, y: peer.position_z },
                      peer.outfit_color,
                      peer.skin_tone,
                      peer.username,
                      false,
                      false,
                      peer.hair_color,
                    ),
                  );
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
