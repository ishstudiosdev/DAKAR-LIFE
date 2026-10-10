# 2D Bitmoji World Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the entire 3D Three.js visual layer with a 2D,
SVG-illustrated Bitmoji/Lagos-Life-style world — layered SVG characters, a
flat illustrated 6-zone map with roads and locked-district markers, and
CSS-driven animation — while leaving every game-logic file untouched.

**Architecture:** A single `<Avatar>` SVG component (layered shapes, colored
by appearance) replaces the Three.js character everywhere it's used. A
single `<svg viewBox="0 0 1000 1000">` map (`map-2d.tsx`) replaces the R3F
`<Canvas>`: zones are `<g>` groups positioned in a 2D coordinate space (data
in `lib/map-data.ts`, a direct 2D port of the deleted `lib/world-data.ts`),
panned via a CSS-transitioned `translate` on an inner group that keeps the
player centered — no camera, no isometric projection, so no camera-relative
input rotation is needed. The orchestrator (`game-world-3d.tsx`, renamed
`game-world.tsx`) keeps its existing travel/action-panel state machine
almost verbatim, only swapping which scene component it mounts, plus 4
logic fixes carried forward from the prior project's final review.

**Tech Stack:** Next.js 15.5.4, React 19.1.1, TypeScript 5.9.3 (strict),
motion 12.23.24. Three.js and all `@react-three/*` packages are removed by
this plan. Plain SVG + CSS, no new rendering dependency.

**Spec:** `docs/superpowers/specs/2026-10-10-2d-bitmoji-world-rewrite-design.md`

## Global Constraints

- No test framework exists. Pure-logic files (`lib/map-data.ts`) are
  verified with a throwaway Node script, same convention as the prior
  project. Rendering/component tasks are verified with `npm run build`
  plus the stated manual check; run `npm run build` at the end of every
  task regardless (per standing instruction from the prior project).
- **Ruling made while writing this plan (not a new round-trip — a small,
  necessary fix to the approved spec's own internal inconsistency):** the
  spec's §7 wizard step order lists "outfit" (garment style: streetwear/
  boubou/business/sport) as its own step, but §4's `AvatarAppearance` type
  omitted an `outfit` field entirely, which would make that step
  pointless (pick a style, see no visual change — the same "dead field"
  problem the 3D project already flagged for faceShape/bodyBuild/height).
  Resolved by extending `AvatarAppearance` with an optional `outfit`
  field that changes only the collar/neckline accent shape (a small
  tinted strip at the torso's top edge) — consistent with the Bitmoji
  reference's "simple flat color with a slightly darker shade for the
  collar line," not a different garment silhouette.
- **Ruling made while writing this plan:** the spec's §4 lists "chat" as
  one of the places the shared Avatar renders, but `ChatMessage` (in the
  untouchable `lib/multiplayer.ts`/`supabase/schema.sql`) only stores
  `author_skin_tone`, not full appearance — rendering a real Avatar for
  other players' chat messages would require extending that schema,
  which directly violates the explicit "DO NOT touch game logic /
  Supabase" instruction. Chat message avatars and voice-room participant
  bubbles both stay as their existing initials-circles, unchanged. The
  shared `<Avatar>` is used everywhere appearance data is actually fully
  available: the map (player, NPCs, and other online players — the
  `OnlinePlayer` type already carries `skin_tone`/`hair_style`/
  `hair_color`/`eye_shape`/`outfit_color`), the creation preview, the top
  HUD badge, and the profile panel. `OnlinePlayer` has no `accessory`
  field, so other players' and NPCs' avatars always render with
  `accessory: "none"` — not a bug, a data-availability limit.
- `Avatar`'s `hairStyle`/`accessory` values must degrade gracefully for
  any unrecognized string (old saves, corrupted data) — never throw, fall
  back to a sane default, same discipline as the 3D project's
  `SimpleCharacter`.
- Map coordinate space: `viewBox="0 0 1000 1000"`. Active zones sit within
  roughly 120–880 on both axes; locked-district markers sit in a ring at
  radius 600 from the map center (500,500), giving the "visible at the
  edges" effect the spec's §5 (echoing the original 2D brief) asks for,
  without needing an oversized viewBox.
- Panning (keeping the player centered) is a CSS `transition: transform`
  on one inner `<g>`, not a `requestAnimationFrame` camera loop — simpler
  to implement and review than the 3D project's `camera.position.lerp`,
  and sufficient for a flat top-down view.

## Review Focus

- **A zone's decorative props overlapping its player-spawn point** (the
  exact bug the 3D project's reviewer caught at Grand Théâtre): every
  zone task must place its illustrated building/fountain/stall art so the
  zone's defined spawn coordinate (used as the final travel waypoint) is
  on open ground, not inside a shape.
- **Stale saved `player.location`** pointing at a district that's locked
  in this 2D map too (e.g. "Médina"): must still resolve to the hub via
  `zoneByName(...) ?? getZone(HUB_ID)`, not crash or render nothing —
  this is a direct port of already-proven logic, but the port itself
  needs verifying, not assumed correct by analogy.
- **The "Sandaga" wizard-neighborhood-name vs "Sandaga Market"
  zone-name mismatch** found in the prior project's review: `zoneByName`
  must resolve the bare "Sandaga" (and no other neighborhood name) to the
  `sandaga` zone, not fall through to the hub.
- **Retargeting travel mid-trip** (tapping a second zone while already
  walking to a first one): must not produce a path computed from a stale
  origin that visually crosses open map space — `travelTo` must ignore
  zone-click requests while a path is already in progress.
- **The waypoint-advance logic calling a second `setState` from inside
  another `setState`'s functional updater** — the exact anti-pattern the
  prior project's reviewer flagged as a StrictMode double-invoke risk:
  the queue-advance must live in its own effect, not nested inside the
  position-updater.

---

### Task 1: 2D map data module

**Files:**
- Create: `lib/map-data.ts`
- Test: temporary `scripts/_verify-map-data.mjs` (deleted after use)

**Interfaces:**
- Consumes: `locations` from `lib/data.ts` (existing export, unchanged).
- Produces: `Zone` type, `ZONES` array, `HUB_ID`, `getZone(id)`,
  `zoneByName(name)`, `bridgeEntry(zone)`, `travelPath(from, to)`,
  `clampToZone(x, y, zone)`, `LockedDistrict` type, `LOCKED_DISTRICTS`
  array. Every later task that needs zone positions/travel math imports
  from here — do not redefine zone positions anywhere else.

- [ ] **Step 1: Write `lib/map-data.ts`**

```ts
import { locations } from "./data";

export type ZoneId =
  | "centre-ville"
  | "plateau"
  | "sandaga"
  | "almadies"
  | "yoff"
  | "grand-theatre";

export type Zone = {
  id: ZoneId;
  name: string;
  position: [number, number]; // SVG viewBox units, 0..1000
  spawn: [number, number];    // where the player stands on arrival — clear of decorative props
  radius: number;
  color: string;
  accent: string;
  description: string;
};

export const ZONES: Zone[] = [
  {
    id: "centre-ville",
    name: "Centre Ville Park",
    position: [500, 500],
    spawn: [500, 560],
    radius: 130,
    color: "#2d6a4f",
    accent: "#e8c468",
    description: "Le parc central ou tout Dakar se retrouve.",
  },
  {
    id: "plateau",
    name: "Plateau",
    position: [230, 230],
    spawn: [230, 290],
    radius: 110,
    color: "#2b3a52",
    accent: "#8fa0b8",
    description: "Bureaux, ministeres et grandes ambitions.",
  },
  {
    id: "sandaga",
    name: "Sandaga Market",
    position: [770, 230],
    spawn: [770, 290],
    radius: 120,
    color: "#e8a72f",
    accent: "#d14e3b",
    description: "Le grand marche, ses tissus et ses bonnes affaires.",
  },
  {
    id: "almadies",
    name: "Almadies",
    position: [230, 770],
    spawn: [230, 690],
    radius: 110,
    color: "#2f9c9a",
    accent: "#eaf4f1",
    description: "Ocean, restaurants et vie nocturne.",
  },
  {
    id: "yoff",
    name: "Yoff",
    position: [500, 900],
    spawn: [500, 850],
    radius: 95,
    color: "#7a5a3c",
    accent: "#2f6a8f",
    description: "Peche, plage et traditions leboues.",
  },
  {
    id: "grand-theatre",
    name: "Grand Theatre",
    position: [770, 770],
    spawn: [770, 850],
    radius: 110,
    color: "#5b3178",
    accent: "#e8c468",
    description: "Lumieres, scene et soirees animees.",
  },
];

export const HUB_ID: ZoneId = "centre-ville";

export function getZone(id: ZoneId): Zone {
  const found = ZONES.find((z) => z.id === id);
  if (!found) throw new Error(`Unknown zone id: ${id}`);
  return found;
}

const nameAliases: Record<string, ZoneId> = {
  // The character-creation wizard's neighborhood option is "Sandaga";
  // the zone's display name is "Sandaga Market". Without this alias,
  // picking "Sandaga" would silently fall through to the hub.
  Sandaga: "sandaga",
};

export function zoneByName(name: string): Zone | undefined {
  const direct = ZONES.find((z) => z.name === name);
  if (direct) return direct;
  const aliasId = nameAliases[name];
  return aliasId ? getZone(aliasId) : undefined;
}

/** Point on a zone's edge facing the hub, where its road meets it. */
export function bridgeEntry(zone: Zone): [number, number] {
  if (zone.id === HUB_ID) return zone.position;
  const hub = getZone(HUB_ID);
  const dx = hub.position[0] - zone.position[0];
  const dy = hub.position[1] - zone.position[1];
  const len = Math.hypot(dx, dy) || 1;
  return [
    zone.position[0] + (dx / len) * zone.radius,
    zone.position[1] + (dy / len) * zone.radius,
  ];
}

/** Waypoints to walk from one zone to another (star topology via the hub). */
export function travelPath(from: ZoneId, to: ZoneId): [number, number][] {
  if (from === to) return [];
  const fromZ = getZone(from);
  const toZ = getZone(to);
  if (from === HUB_ID) return [bridgeEntry(toZ), toZ.spawn];
  if (to === HUB_ID) return [bridgeEntry(fromZ), toZ.spawn];
  return [bridgeEntry(fromZ), getZone(HUB_ID).position, bridgeEntry(toZ), toZ.spawn];
}

/** Clamp a local-movement target to stay within a zone's circular bounds. */
export function clampToZone(x: number, y: number, zone: Zone): [number, number] {
  const dx = x - zone.position[0];
  const dy = y - zone.position[1];
  const dist = Math.hypot(dx, dy);
  const maxDist = zone.radius - 15;
  if (dist <= maxDist || dist === 0) return [x, y];
  const scale = maxDist / dist;
  return [zone.position[0] + dx * scale, zone.position[1] + dy * scale];
}

export type LockedDistrict = {
  name: string;
  position: [number, number];
  cost: number;
  color: string;
};

const activeBaseNames = new Set(["Sandaga", "Plateau", "Almadies", "Yoff"]);

export const LOCKED_DISTRICTS: LockedDistrict[] = locations
  .filter((l) => !activeBaseNames.has(l.name))
  .map((l, i, arr) => {
    const angle = (i / arr.length) * Math.PI * 2;
    const ringRadius = 600;
    return {
      name: l.name,
      position: [500 + Math.cos(angle) * ringRadius, 500 + Math.sin(angle) * ringRadius] as [number, number],
      cost: l.cost,
      color: l.tone,
    };
  });
```

- [ ] **Step 2: Verify with a throwaway script**

Create `scripts/_verify-map-data.mjs`:

```js
import { ZONES, HUB_ID, getZone, zoneByName, travelPath, clampToZone, LOCKED_DISTRICTS } from "../lib/map-data.ts";

console.log("zone count:", ZONES.length); // expect 6
console.log("hub:", HUB_ID); // expect centre-ville
console.log("by name Sandaga Market:", zoneByName("Sandaga Market")?.id); // expect sandaga
console.log("alias Sandaga:", zoneByName("Sandaga")?.id); // expect sandaga
console.log("unrelated name Medina:", zoneByName("Médina")); // expect undefined
console.log("path plateau->yoff:", travelPath("plateau", "yoff").length); // expect 4
console.log("path centre-ville->yoff:", travelPath("centre-ville", "yoff").length); // expect 2
console.log("clamp far point:", clampToZone(5000, 5000, getZone("plateau")));
console.log("locked count:", LOCKED_DISTRICTS.length); // expect 15
console.log("locked excludes Sandaga:", !LOCKED_DISTRICTS.some((d) => d.name === "Sandaga")); // expect true
```

Run: `npx -y tsx scripts/_verify-map-data.mjs`

Expected: zone count 6, hub `centre-ville`, "Sandaga Market"→`sandaga`,
alias "Sandaga"→`sandaga`, "Médina"→`undefined` (it's a locked district,
correctly NOT aliased to anything active), plateau→yoff path length 4,
centre-ville→yoff path length 2, clamp point within ~95 of plateau's
center (230,230), locked count 15, excludes-Sandaga `true`. If the alias
check or the Médina check fails, the alias map in Step 1 is wrong — fix
before continuing.

- [ ] **Step 3: Delete the verification script**

```bash
rm scripts/_verify-map-data.mjs
```

- [ ] **Step 4: Commit**

```bash
git add lib/map-data.ts
git commit -m "feat: add 2D map data module for the 6-zone layout"
```

---

### Task 2: Avatar SVG system

**Files:**
- Create: `components/avatar/avatar.tsx`
- Modify: `app/globals.css` (append new keyframes, do not change existing ones)

**Interfaces:**
- Produces: `AvatarAppearance` type, `Avatar` component,
  `props: {appearance: AvatarAppearance; size?: number; animation?: "idle"|"walk"|"talk"}`.
  Consumed by every later rendering task (NPC wander, all 6 zones' demo
  NPCs, map-2d.tsx's player/online-player rendering, the orchestrator's
  TopHud/Profile, and the character-creation wizard).

- [ ] **Step 1: Write `components/avatar/avatar.tsx`**

```tsx
"use client";

export type AvatarAppearance = {
  skinTone: string;
  outfitColor: string;
  outfit?: "streetwear" | "boubou" | "business" | "sport";
  hairStyle?: "afro" | "braids" | "short" | "dreads" | "bald";
  hairColor?: string;
  eyeShape?: "round" | "almond";
  accessory?: "none" | "glasses" | "chain" | "cap" | "earrings";
};

const collarAccents: Record<string, string> = {
  streetwear: "#00000020",
  boubou: "#ffffff30",
  business: "#00000045",
  sport: "#ffffff20",
};

const braidOffsets = [-20, -11, -2, 7, 16];
const dreadOffsets = [-16, -6, 6, 16];

export function Avatar({
  appearance,
  size = 40,
  animation = "idle",
}: {
  appearance: AvatarAppearance;
  size?: number;
  animation?: "idle" | "walk" | "talk";
}) {
  const skinTone = appearance.skinTone || "#9b5e3c";
  const outfitColor = appearance.outfitColor || "#2d6a4f";
  const hairColor = appearance.hairColor || "#140c08";
  const hairStyle = appearance.hairStyle ?? "short";
  const eyeShape = appearance.eyeShape ?? "round";
  const accessory = appearance.accessory ?? "none";
  const outfit = appearance.outfit ?? "streetwear";
  const collarAccent = collarAccents[outfit] ?? collarAccents.streetwear;
  const animClass = animation === "walk" ? "avatar-walk-tilt" : "avatar-idle-bounce";
  const eyeRx = eyeShape === "almond" ? 7 : 8;
  const eyeRy = eyeShape === "almond" ? 5 : 8;

  return (
    <svg
      viewBox="0 0 100 170"
      width={size}
      height={size * 1.7}
      className={animClass}
      style={{ overflow: "visible" }}
    >
      {hairStyle === "afro" && <circle cx={50} cy={32} r={34} fill={hairColor} />}

      <rect x={36} y={122} width={11} height={32} rx={5.5} fill={skinTone} />
      <rect x={53} y={122} width={11} height={32} rx={5.5} fill={skinTone} />
      <ellipse cx={41.5} cy={156} rx={8} ry={4} fill={skinTone} />
      <ellipse cx={58.5} cy={156} rx={8} ry={4} fill={skinTone} />

      <rect x={16} y={82} width={14} height={34} rx={7} fill={skinTone} transform="rotate(8 23 99)" />
      <rect x={70} y={82} width={14} height={34} rx={7} fill={skinTone} transform="rotate(-8 77 99)" />

      <rect x={31} y={76} width={38} height={48} rx={16} fill={outfitColor} />
      <rect x={40} y={76} width={20} height={8} rx={4} fill={collarAccent} />

      <ellipse cx={50} cy={38} rx={28} ry={24} fill={skinTone} />

      {hairStyle === "short" && (
        <path d="M22 30 Q50 2 78 30 L78 20 Q50 -6 22 20 Z" fill={hairColor} />
      )}
      {hairStyle === "braids" &&
        braidOffsets.map((dx) => (
          <rect key={dx} x={50 + dx - 2.5} y={30} width={5} height={38} rx={2.5} fill={hairColor} />
        ))}
      {hairStyle === "dreads" &&
        dreadOffsets.map((dx) => (
          <rect key={dx} x={50 + dx - 4} y={28} width={8} height={40} rx={4} fill={hairColor} />
        ))}

      <circle cx={30} cy={46} r={5} fill="#ff9a9a" opacity={0.45} />
      <circle cx={70} cy={46} r={5} fill="#ff9a9a" opacity={0.45} />

      <ellipse cx={39} cy={36} rx={eyeRx} ry={eyeRy} fill="#fff" />
      <ellipse cx={61} cy={36} rx={eyeRx} ry={eyeRy} fill="#fff" />
      <circle cx={39} cy={36} r={3.2} fill="#2a1810" />
      <circle cx={61} cy={36} r={3.2} fill="#2a1810" />

      <path d="M32 26 Q39 22 46 25" stroke={hairColor} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <path d="M54 25 Q61 22 68 26" stroke={hairColor} strokeWidth={2.4} fill="none" strokeLinecap="round" />

      <circle cx={50} cy={44} r={1.6} fill="#00000022" />

      <path d="M43 50 Q50 55 57 50" stroke="#2a1810" strokeWidth={2.2} fill="none" strokeLinecap="round" />

      {accessory === "glasses" && (
        <g stroke="#2a1810" strokeWidth={2} fill="none">
          <circle cx={39} cy={36} r={9} />
          <circle cx={61} cy={36} r={9} />
          <line x1={48} y1={36} x2={52} y2={36} />
        </g>
      )}
      {accessory === "earrings" && (
        <>
          <circle cx={23} cy={42} r={2.4} fill="#ffd34d" />
          <circle cx={77} cy={42} r={2.4} fill="#ffd34d" />
        </>
      )}
      {accessory === "chain" && (
        <path d="M38 96 Q50 104 62 96" stroke="#ffd34d" strokeWidth={2.4} fill="none" strokeLinecap="round" />
      )}
      {accessory === "cap" && (
        <path d="M18 24 Q50 -2 82 24 L82 16 Q50 -10 18 16 Z" fill="#2a1810" />
      )}
    </svg>
  );
}
```

- [ ] **Step 2: Append animation keyframes to `app/globals.css`**

Add at the end of the file (after the existing `@media (prefers-reduced-motion: reduce)` block — or before it, either is fine since that block already covers all animations generically via the universal selector):

```css

@keyframes avatar-idle-bounce { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
@keyframes avatar-walk-tilt { 0%, 100% { transform: rotate(-2deg) } 50% { transform: rotate(2deg) } }
@keyframes avatar-preview-wobble { 0%, 100% { transform: scaleX(1) } 50% { transform: scaleX(.94) } }
@keyframes window-flicker { 0%, 100% { opacity: .85 } 50% { opacity: .5 } }
@keyframes car-drive { from { offset-distance: 0% } to { offset-distance: 100% } }
@keyframes stall-flutter { 0%, 100% { transform: rotate(-1.5deg) } 50% { transform: rotate(1.5deg) } }
@keyframes chimney-smoke { 0% { transform: translateY(0) scale(.6); opacity: .5 } 100% { transform: translateY(-14px) scale(1.3); opacity: 0 } }

.avatar-idle-bounce { animation: avatar-idle-bounce 2.2s ease-in-out infinite; transform-origin: 50% 100% }
.avatar-walk-tilt { animation: avatar-walk-tilt .45s ease-in-out infinite; transform-origin: 50% 100% }
.avatar-preview-wobble { animation: avatar-preview-wobble 3.4s ease-in-out infinite; transform-origin: 50% 100% }
```

- [ ] **Step 3: Verify**

Run: `npm run build`

Expected: build succeeds (not yet mounted anywhere — type-check only; the
visual check happens once map-2d.tsx and the wizard mount it, later
tasks).

- [ ] **Step 4: Commit**

```bash
git add components/avatar/avatar.tsx app/globals.css
git commit -m "feat: add layered SVG Avatar system with idle/walk animation"
```

---

### Task 3: NPC wander behavior (2D)

**Files:**
- Create: `components/map/npc-wanderer-2d.tsx`

**Interfaces:**
- Consumes: `Zone` type from `@/lib/map-data`; `Avatar`, `AvatarAppearance`
  from `@/components/avatar/avatar`.
- Produces: `NpcWanderer2D` component, `props: {zone: Zone; seed: number}`.
  Consumed by every zone task (Tasks 4–9).

- [ ] **Step 1: Write `components/map/npc-wanderer-2d.tsx`**

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar, type AvatarAppearance } from "@/components/avatar/avatar";
import type { Zone } from "@/lib/map-data";

const palette: AvatarAppearance[] = [
  { skinTone: "#70402b", outfitColor: "#d99f28", hairStyle: "braids", hairColor: "#150d09" },
  { skinTone: "#965b3b", outfitColor: "#1d7657", hairStyle: "short", hairColor: "#140c08" },
  { skinTone: "#4d291d", outfitColor: "#cc5d43", hairStyle: "afro", hairColor: "#100a08" },
  { skinTone: "#815035", outfitColor: "#3274a0", hairStyle: "bald" },
  { skinTone: "#9b5e3c", outfitColor: "#8d3d2f", hairStyle: "dreads", hairColor: "#1a0f08" },
];

function randomPointIn(zone: Zone): [number, number] {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.random() * Math.max(10, zone.radius - 25);
  return [zone.position[0] + Math.cos(angle) * dist, zone.position[1] + Math.sin(angle) * dist];
}

export function NpcWanderer2D({ zone, seed }: { zone: Zone; seed: number }) {
  const [pos, setPos] = useState<[number, number]>(() => randomPointIn(zone));
  const [walking, setWalking] = useState(false);
  const target = useRef<[number, number]>(pos);
  const idleUntil = useRef(0);

  useEffect(() => {
    const t = setInterval(() => {
      const now = performance.now() / 1000;
      if (now < idleUntil.current) return;
      setPos(([x, y]) => {
        const [tx, ty] = target.current;
        const dx = tx - x;
        const dy = ty - y;
        const dist = Math.hypot(dx, dy);
        if (dist < 3) {
          idleUntil.current = now + 2 + Math.random() * 3;
          target.current = randomPointIn(zone);
          setWalking(false);
          return [x, y];
        }
        if (!walking) setWalking(true);
        const step = 1.4;
        return [x + (dx / dist) * step, y + (dy / dist) * step];
      });
    }, 60);
    return () => clearInterval(t);
  }, [zone, walking]);

  // Avatar's own viewBox is "0 0 100 170", so at size=28 it renders a
  // 28x47.6 box with its top-left corner at the translate point, not
  // centered on it. Offsetting by roughly half-width/half-head-height
  // centers the character reasonably on the wander position without
  // needing exact centroid math.
  return (
    <g style={{ transition: "transform 60ms linear" }} transform={`translate(${pos[0] - 14}, ${pos[1] - 24})`}>
      <Avatar appearance={palette[seed % palette.length]} size={28} animation={walking ? "walk" : "idle"} />
    </g>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds (type-check only, not yet mounted).

- [ ] **Step 3: Commit**

```bash
git add components/map/npc-wanderer-2d.tsx
git commit -m "feat: add 2D NPC wander behavior for demo players"
```

---

### Task 4: Centre Ville Park zone (the hub)

**Files:**
- Create: `components/map/zones/centre-ville.tsx`

**Interfaces:**
- Consumes: `getZone("centre-ville")` from `@/lib/map-data`;
  `NpcWanderer2D` from `../npc-wanderer-2d`.
- Produces: `CentreVilleZone` component, `props: {onClick: () => void}`.
  Consumed by Task 11.

- [ ] **Step 1: Write `components/map/zones/centre-ville.tsx`**

```tsx
"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("centre-ville");

export function CentreVilleZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#1e4a35" strokeWidth={6} />

      {/* fountain, offset from the spawn point */}
      <circle cx={cx} cy={cy - 60} r={30} fill={zone.accent} />
      <circle cx={cx} cy={cy - 60} r={20} fill="#6fc7d8" opacity={0.85} />
      <circle cx={cx} cy={cy - 60} r={4} fill="#d4a94a" />

      {/* trees */}
      {[[-70, -30], [70, -30], [-70, 40], [70, 40], [-40, 80], [40, -90]].map(([dx, dy], i) => (
        <g key={i} transform={`translate(${cx + dx}, ${cy + dy})`}>
          <rect x={-3} y={0} width={6} height={14} fill="#5a3d22" />
          <circle cx={0} cy={-6} r={14} fill="#2c7a49" />
        </g>
      ))}

      {/* benches */}
      {[[-45, 0], [45, 0]].map(([dx, dy], i) => (
        <rect key={i} x={cx + dx - 14} y={cy + dy} width={28} height={8} rx={3} fill="#8a5b37" />
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" className="fill-white text-[15px] font-black">
        Centre Ville Park
      </text>

      <NpcWanderer2D zone={zone} seed={0} />
      <NpcWanderer2D zone={zone} seed={1} />
      <NpcWanderer2D zone={zone} seed={2} />
      <NpcWanderer2D zone={zone} seed={3} />
    </g>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds. If the `className="fill-white text-[15px]
font-black"` on an `<text>` SVG element raises a type error (some
TypeScript/React SVG typings are stricter about `className` on text
nodes than on `<div>`), replace it with inline `style={{ fill: "#fff",
fontSize: 15, fontWeight: 900 }}` and rebuild — note this adjustment in
your task notes if it's needed, since the same pattern repeats in every
zone's label and the locked-marker task.

- [ ] **Step 3: Commit**

```bash
git add components/map/zones/centre-ville.tsx
git commit -m "feat: add Centre Ville Park 2D zone (hub)"
```

---

### Task 5: Plateau zone

**Files:**
- Create: `components/map/zones/plateau.tsx`

- [ ] **Step 1: Write `components/map/zones/plateau.tsx`**

```tsx
"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("plateau");

const towers: { dx: number; dy: number; w: number; h: number }[] = [
  { dx: -55, dy: -20, w: 26, h: 60 },
  { dx: -10, dy: 10, w: 30, h: 85 },
  { dx: 35, dy: -30, w: 22, h: 48 },
  { dx: 60, dy: 25, w: 26, h: 65 },
];

export function PlateauZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#182636" strokeWidth={6} />

      {towers.map((t, i) => (
        <g key={i} transform={`translate(${cx + t.dx}, ${cy + t.dy})`}>
          <rect x={-t.w / 2} y={-t.h} width={t.w} height={t.h} rx={2} fill={zone.accent} />
          {Array.from({ length: Math.floor(t.h / 14) }).map((_, row) => (
            <rect
              key={row}
              x={-t.w / 2 + 4}
              y={-t.h + 6 + row * 14}
              width={t.w - 8}
              height={6}
              fill="#ffe08a"
              opacity={0.7}
              className="window-flicker"
              style={{ animationDelay: `${(row + i) * 0.3}s` }}
            />
          ))}
        </g>
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Plateau
      </text>

      <NpcWanderer2D zone={zone} seed={10} />
      <NpcWanderer2D zone={zone} seed={11} />
      <NpcWanderer2D zone={zone} seed={12} />
    </g>
  );
}
```

- [ ] **Step 2: Add the `.window-flicker` CSS class**

The `window-flicker` keyframe was added in Task 2, but no CSS rule applies
it yet. Add to `app/globals.css` (append, don't disturb existing rules):

```css
.window-flicker { animation: window-flicker 3s ease-in-out infinite }
```

- [ ] **Step 3: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 4: Commit**

```bash
git add components/map/zones/plateau.tsx app/globals.css
git commit -m "feat: add Plateau 2D zone with flickering office windows"
```

---

### Task 6: Sandaga Market zone

**Files:**
- Create: `components/map/zones/sandaga.tsx`

- [ ] **Step 1: Write `components/map/zones/sandaga.tsx`**

```tsx
"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("sandaga");

const stallPositions: [number, number][] = [
  [-60, -50], [-30, -60], [0, -55], [30, -60], [60, -50],
  [-55, 30], [-20, 35], [15, 30], [50, 35],
];
const awningColors = ["#e6ad27", "#d14e3b", "#24785b", "#e8c064"];

export function SandagaZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#a66a18" strokeWidth={6} />

      {stallPositions.map(([dx, dy], i) => (
        <g
          key={i}
          transform={`translate(${cx + dx}, ${cy + dy})`}
          className="stall-flutter"
          style={{ animationDelay: `${i * 0.2}s`, transformOrigin: "center" }}
        >
          <rect x={-12} y={0} width={24} height={16} fill="#77502f" />
          <rect x={-15} y={-6} width={30} height={7} rx={2} fill={awningColors[i % awningColors.length]} />
        </g>
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Sandaga Market
      </text>

      <NpcWanderer2D zone={zone} seed={20} />
      <NpcWanderer2D zone={zone} seed={21} />
      <NpcWanderer2D zone={zone} seed={22} />
      <NpcWanderer2D zone={zone} seed={23} />
      <NpcWanderer2D zone={zone} seed={24} />
    </g>
  );
}
```

- [ ] **Step 2: Add the `.stall-flutter` CSS class**

Append to `app/globals.css`:

```css
.stall-flutter { animation: stall-flutter 2.4s ease-in-out infinite }
```

- [ ] **Step 3: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 4: Commit**

```bash
git add components/map/zones/sandaga.tsx app/globals.css
git commit -m "feat: add Sandaga Market 2D zone with fluttering stall awnings"
```

---

### Task 7: Almadies zone

**Files:**
- Create: `components/map/zones/almadies.tsx`

- [ ] **Step 1: Write `components/map/zones/almadies.tsx`**

```tsx
"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("almadies");

const palmPositions: [number, number][] = [
  [-55, -40], [55, -40], [-55, 45], [55, 45],
];
// dy values keep every building's top edge well south of the spawn
// point (zone.spawn is 80 units north of center) — a direct fix for the
// class of bug this plan's Review Focus calls out (player spawning
// inside a decorative prop).
const buildingPositions: [number, number, number][] = [
  [-15, 10, 46], [10, 35, 58], [35, -10, 36],
];

export function AlmadiesZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      {/* ocean edge, offset so it doesn't cover the spawn point at [cx, cy-60] */}
      <path
        d={`M ${cx - zone.radius} ${cy + zone.radius * 0.5} A ${zone.radius} ${zone.radius} 0 0 0 ${cx + zone.radius} ${cy + zone.radius * 0.5}`}
        fill="#3fa0b8"
        opacity={0.6}
      />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#1f6d6b" strokeWidth={6} />

      {buildingPositions.map(([dx, dy, h], i) => (
        <rect key={i} x={cx + dx - 11} y={cy + dy - h} width={22} height={h} rx={3} fill={zone.accent} />
      ))}

      {palmPositions.map(([dx, dy], i) => (
        <g key={i} transform={`translate(${cx + dx}, ${cy + dy})`}>
          <rect x={-2.5} y={-28} width={5} height={28} fill="#73502e" />
          <circle cx={0} cy={-32} r={12} fill="#2c7a49" />
        </g>
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Almadies
      </text>

      <NpcWanderer2D zone={zone} seed={30} />
      <NpcWanderer2D zone={zone} seed={31} />
      <NpcWanderer2D zone={zone} seed={32} />
    </g>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add components/map/zones/almadies.tsx
git commit -m "feat: add Almadies 2D zone with ocean edge and palms"
```

---

### Task 8: Yoff zone

**Files:**
- Create: `components/map/zones/yoff.tsx`

- [ ] **Step 1: Write `components/map/zones/yoff.tsx`**

```tsx
"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("yoff");

const housePositions: [number, number][] = [
  [-50, -35], [-20, -48], [15, -40], [48, -28], [0, -10],
];
const boatPositions: [number, number][] = [[-40, 35], [40, 40]];

export function YoffZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#4a3220" strokeWidth={6} />

      {housePositions.map(([dx, dy], i) => (
        <g key={i} transform={`translate(${cx + dx}, ${cy + dy})`}>
          <rect x={-10} y={0} width={20} height={16} fill="#8a5b37" />
          <path d="M-13 0 L0 -14 L13 0 Z" fill="#2f6a8f" />
          {i === 0 && (
            <>
              <rect x={6} y={-20} width={3} height={10} fill="#5a3d22" />
              <circle className="chimney-smoke" cx={7.5} cy={-24} r={3} fill="#cfcfcf" opacity={0.6} />
            </>
          )}
        </g>
      ))}

      {boatPositions.map(([dx, dy], i) => (
        <g key={i} transform={`translate(${cx + dx}, ${cy + dy})`}>
          <rect x={-14} y={0} width={28} height={9} rx={4} fill="#c9833f" />
          <rect x={-1} y={-16} width={2} height={16} fill="#4a3a28" />
        </g>
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Yoff
      </text>

      <NpcWanderer2D zone={zone} seed={40} />
      <NpcWanderer2D zone={zone} seed={41} />
      <NpcWanderer2D zone={zone} seed={42} />
    </g>
  );
}
```

- [ ] **Step 2: Add the `.chimney-smoke` CSS class**

Append to `app/globals.css`:

```css
.chimney-smoke { animation: chimney-smoke 2.6s ease-out infinite }
```

- [ ] **Step 3: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 4: Commit**

```bash
git add components/map/zones/yoff.tsx app/globals.css
git commit -m "feat: add Yoff 2D zone with boats and chimney smoke"
```

---

### Task 9: Grand Théâtre zone

**Files:**
- Create: `components/map/zones/grand-theatre.tsx`

- [ ] **Step 1: Write `components/map/zones/grand-theatre.tsx`**

```tsx
"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("grand-theatre");

// Stage lights pulse via CSS (window-flicker reused at a faster rate
// through inline animationDuration) rather than a real light source —
// there is no lighting model in 2D SVG, so "always lit" simply means
// these shapes are always drawn at full opacity/color, pulsing for life.
const lightColors = ["#ff5fb0", "#ffd34d", "#5fe0ff", "#9a6bff"];

export function GrandTheatreZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#2f1a40" strokeWidth={6} />

      {/* building, offset up from the spawn point at [cx, cy+80] */}
      <rect x={cx - 48} y={cy - 60} width={96} height={70} rx={4} fill="#5b3178" />
      <rect x={cx - 30} y={cy - 40} width={60} height={24} fill={zone.accent} opacity={0.9} />

      {lightColors.map((color, i) => (
        <circle
          key={color}
          cx={cx - 45 + i * 30}
          cy={cy + 20}
          r={6}
          fill={color}
          className="window-flicker"
          style={{ animationDuration: "1.1s", animationDelay: `${i * 0.15}s` }}
        />
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Grand Theatre
      </text>

      <NpcWanderer2D zone={zone} seed={50} />
      <NpcWanderer2D zone={zone} seed={51} />
      <NpcWanderer2D zone={zone} seed={52} />
    </g>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add components/map/zones/grand-theatre.tsx
git commit -m "feat: add Grand Theatre 2D zone with pulsing stage lights"
```

---

### Task 10: Locked district marker (2D)

**Files:**
- Create: `components/map/locked-zone-marker.tsx`

**Interfaces:**
- Consumes: `LockedDistrict` type from `@/lib/map-data`.
- Produces: `LockedZoneMarker` component,
  `props: {district: LockedDistrict; onClick: (name: string) => void}`.
  Consumed by Task 11. Deliberately plain SVG `<text>`, not a DOM portal
  — the exact class of bug the 3D project hit (drei's `<Html>` racing
  React 19's concurrent rendering with many simultaneous instances)
  cannot occur here by construction, since nothing in this component ever
  leaves the SVG tree.

- [ ] **Step 1: Write `components/map/locked-zone-marker.tsx`**

```tsx
"use client";

import type { LockedDistrict } from "@/lib/map-data";

export function LockedZoneMarker({
  district,
  onClick,
}: {
  district: LockedDistrict;
  onClick: (name: string) => void;
}) {
  const [cx, cy] = district.position;
  return (
    <g
      onClick={() => onClick(district.name)}
      style={{ cursor: "pointer" }}
      opacity={0.55}
    >
      <circle cx={cx} cy={cy} r={55} fill={district.color} opacity={0.5} />
      <circle cx={cx} cy={cy} r={55} fill="none" stroke="#2a241e" strokeWidth={3} strokeDasharray="6 5" />
      <text x={cx} y={cy - 4} textAnchor="middle" style={{ fill: "#2a241e", fontSize: 18, fontWeight: 900 }}>
        🔒
      </text>
      <text x={cx} y={cy + 16} textAnchor="middle" style={{ fill: "#2a241e", fontSize: 11, fontWeight: 700 }}>
        {district.name}
      </text>
      <text x={cx} y={cy + 30} textAnchor="middle" style={{ fill: "#2a241e", fontSize: 9 }}>
        Bientôt
      </text>
    </g>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add components/map/locked-zone-marker.tsx
git commit -m "feat: add locked-district 2D marker (plain SVG, no DOM portal)"
```

---

### Task 11: Map composition (`map-2d.tsx`)

**Files:**
- Create: `components/map/map-2d.tsx`

**Interfaces:**
- Consumes: all 6 zone components, `LockedZoneMarker`, `Avatar`,
  `AvatarAppearance` from `@/components/avatar/avatar`, `ZONES`,
  `LOCKED_DISTRICTS`, `zoneByName` from `@/lib/map-data`, `OnlinePlayer`
  type from `@/lib/multiplayer`.
- Produces: default export `Map2D` component with this prop signature
  (replaces `World6`'s role for `game-world.tsx`):

```ts
{
  appearance: AvatarAppearance;
  playerPosition: [number, number]; // viewBox units
  walking: boolean;
  onlinePlayers?: OnlinePlayer[];
  onZoneClick: (zoneName: string) => void;
  onLockedClick: (districtName: string) => void;
}
```

Task 12 (`game-world.tsx`) imports this component and calls it `<Scene>`.

- [ ] **Step 1: Write `components/map/map-2d.tsx`**

```tsx
"use client";

import { useRef, useState } from "react";
import { ZONES, LOCKED_DISTRICTS, zoneByName } from "@/lib/map-data";
import type { OnlinePlayer } from "@/lib/multiplayer";
import { Avatar, type AvatarAppearance } from "@/components/avatar/avatar";
import { LockedZoneMarker } from "./locked-zone-marker";
import { CentreVilleZone } from "./zones/centre-ville";
import { PlateauZone } from "./zones/plateau";
import { SandagaZone } from "./zones/sandaga";
import { AlmadiesZone } from "./zones/almadies";
import { YoffZone } from "./zones/yoff";
import { GrandTheatreZone } from "./zones/grand-theatre";

const HUB = ZONES.find((z) => z.id === "centre-ville")!;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 2;

export default function Map2D({
  appearance,
  playerPosition,
  walking,
  onlinePlayers = [],
  onZoneClick,
  onLockedClick,
}: {
  appearance: AvatarAppearance;
  playerPosition: [number, number];
  walking: boolean;
  onlinePlayers?: OnlinePlayer[];
  onZoneClick: (zoneName: string) => void;
  onLockedClick: (districtName: string) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const pinchStart = useRef<number | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const [a, b] = [e.touches[0], e.touches[1]];
      pinchStart.current = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStart.current) {
      const [a, b] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const delta = dist / pinchStart.current;
      setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z * delta)));
      pinchStart.current = dist;
    }
  };
  const onTouchEnd = () => {
    pinchStart.current = null;
  };
  const onWheel = (e: React.WheelEvent) => {
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z - e.deltaY * 0.001)));
  };

  const [px, py] = playerPosition;
  const translateX = 500 - px;
  const translateY = 500 - py;

  return (
    <div
      className="dakar-map h-full w-full overflow-hidden"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onWheel={onWheel}
    >
      <svg viewBox="0 0 1000 1000" className="h-full w-full">
        <g
          style={{ transition: "transform 120ms linear", transformOrigin: "500px 500px" }}
          transform={`scale(${zoom}) translate(${translateX}, ${translateY})`}
        >
          {LOCKED_DISTRICTS.map((d) => (
            <LockedZoneMarker key={d.name} district={d} onClick={onLockedClick} />
          ))}

          <Roads />

          <CentreVilleZone onClick={() => onZoneClick("Centre Ville Park")} />
          <PlateauZone onClick={() => onZoneClick("Plateau")} />
          <SandagaZone onClick={() => onZoneClick("Sandaga Market")} />
          <AlmadiesZone onClick={() => onZoneClick("Almadies")} />
          <YoffZone onClick={() => onZoneClick("Yoff")} />
          <GrandTheatreZone onClick={() => onZoneClick("Grand Theatre")} />

          <g
            style={{ transition: "transform 120ms linear" }}
            transform={`translate(${px}, ${py})`}
          >
            <g transform="translate(-14, -24)">
              <Avatar appearance={appearance} size={28} animation={walking ? "walk" : "idle"} />
            </g>
          </g>

          {onlinePlayers.slice(0, 12).map((p, i) => (
            <NetworkAvatar key={p.id} player={p} fallback={i} />
          ))}
        </g>
      </svg>
    </div>
  );
}

function Roads() {
  return (
    <g stroke="#c9a26a" strokeWidth={26} strokeLinecap="round" opacity={0.85}>
      {ZONES.filter((z) => z.id !== "centre-ville").map((z) => (
        <line key={z.id} x1={HUB.position[0]} y1={HUB.position[1]} x2={z.position[0]} y2={z.position[1]} />
      ))}
      <Car points={[HUB.position, ZONES[2].position]} duration={9} />
      <Car points={[HUB.position, ZONES[4].position]} duration={7} />
    </g>
  );
}

function Car({ points, duration }: { points: [number, number][]; duration: number }) {
  const id = `car-path-${points.map((p) => p.join(",")).join("-")}`;
  return (
    <>
      <path id={id} d={`M ${points[0][0]} ${points[0][1]} L ${points[1][0]} ${points[1][1]}`} fill="none" stroke="none" />
      <rect width={10} height={6} rx={2} fill="#2a1810">
        <animateMotion dur={`${duration}s`} repeatCount="indefinite">
          <mpath href={`#${id}`} />
        </animateMotion>
      </rect>
    </>
  );
}

function NetworkAvatar({ player, fallback }: { player: OnlinePlayer; fallback: number }) {
  const x = Number.isFinite(player.position_x) ? player.position_x : HUB.position[0] + (fallback % 2 ? 30 : -30);
  const y = Number.isFinite(player.position_z) ? player.position_z : HUB.position[1] + 40 - fallback * 10;
  return (
    <g style={{ transition: "transform 200ms linear" }} transform={`translate(${x - 14}, ${y - 24})`}>
      <Avatar
        appearance={{
          skinTone: player.skin_tone,
          outfitColor: player.outfit_color,
          hairStyle: player.hair_style as AvatarAppearance["hairStyle"],
          hairColor: player.hair_color,
          eyeShape: player.eye_shape as AvatarAppearance["eyeShape"],
        }}
        size={26}
        animation="idle"
      />
    </g>
  );
}
```

Note: `zoneByName` is imported but unused in this file — it's listed in
the Interfaces/Consumes block because `map-2d.tsx` originally seemed like
a natural place for name resolution, but that resolution actually belongs
to the orchestrator (Task 12), which already needs it for travel
decisions. Remove the unused `zoneByName` import here before running the
build in Step 2, to avoid an unused-import build failure (the same class
of mistake caught during the 3D project's Sandaga-zone task — fix it at
write time here instead of discovering it at build time).

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds (not yet mounted by any route — type-check only;
full visual check happens in Task 12).

- [ ] **Step 3: Commit**

```bash
git add components/map/map-2d.tsx
git commit -m "feat: compose the 2D map with roads, cars, pinch-zoom, and pan-to-follow"
```

---

### Task 12: Orchestrator rewrite (`game-world-3d.tsx` → `game-world.tsx`)

**Files:**
- Delete: `components/game-world-3d.tsx` (content moves to the new file;
  `git mv` preserves history)
- Create (via rename): `components/game-world.tsx`
- Modify: `app/game/page.tsx` (one import path + component name update)

**Interfaces:**
- Consumes: `Map2D` (default export) from `@/components/map/map-2d`;
  `ZONES`, `LOCKED_DISTRICTS`, `HUB_ID`, `getZone`, `zoneByName`,
  `clampToZone`, `travelPath`, `type Zone` from `@/lib/map-data`;
  `getJobSalary` from `@/lib/job-salary` (unchanged); `randomExploreOutcome`
  from `@/lib/events` (unchanged); `needsThatCrossedWarning` from
  `@/lib/needs-decay` (unchanged — now also used here, not just in
  `game-provider.tsx`'s decay tick).
- Produces: `GameWorld` component (renamed from `GameWorld3D`, no props).
  `app/game/page.tsx` imports it as `GameWorld` from `./game-world`.

- [ ] **Step 1: Rename the file**

```bash
git mv components/game-world-3d.tsx components/game-world.tsx
```

- [ ] **Step 2: Replace the entire content of `components/game-world.tsx`**

```tsx
"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { money, useGame } from "./game-provider";
import {
  ZONES,
  LOCKED_DISTRICTS,
  HUB_ID,
  getZone,
  zoneByName,
  clampToZone,
  travelPath,
  type Zone,
} from "@/lib/map-data";
import { getJobSalary } from "@/lib/job-salary";
import { randomExploreOutcome } from "@/lib/events";
import { needsThatCrossedWarning, type Needs } from "@/lib/needs-decay";
import { Avatar } from "@/components/avatar/avatar";
import { DailyBonus } from "./daily-bonus";
import { CulturalEventsHud } from "./cultural-events";
import {
  Bed,
  Briefcase,
  ChatCircleDots,
  Coins,
  ForkKnife,
  ShoppingBagOpen,
  X,
  Compass,
} from "./icons";
import { heartbeat } from "@/lib/multiplayer";

const Scene = dynamic(() => import("@/components/map/map-2d"), { ssr: false, loading: () => <WorldLoading /> });
const VoiceRoom = dynamic(() => import("./voice-room").then((m) => m.VoiceRoom), { ssr: false });

const needs = [
  ["🍖", "hunger", "Faim"],
  ["⚡", "energy", "Énergie"],
  ["😊", "fun", "Humeur"],
  ["👥", "social", "Social"],
  ["🚿", "hygiene", "Hygiène"],
] as const;

const needLabels: Record<string, string> = {
  hunger: "Faim",
  energy: "Énergie",
  fun: "Humeur",
  social: "Social",
  hygiene: "Hygiène",
};

export function GameWorld() {
  const { player, update, spend, earn, notify, onlinePlayers, supabaseId, isDemo } = useGame();

  const startZone = zoneByName(player.location) ?? getZone(HUB_ID);
  const [position, setPosition] = useState<[number, number]>([startZone.spawn[0], startZone.spawn[1]]);
  const [direction, setDirection] = useState<[number, number]>([0, 0]);
  const [pathQueue, setPathQueue] = useState<[number, number][] | null>(null);
  const [arrivedAt, setArrivedAt] = useState<Zone | null>(startZone);
  const [mapOpen, setMapOpen] = useState(false);
  const [action, setAction] = useState<{ name: string; left: number; total: number } | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [profile, setProfile] = useState(false);
  const travelTarget = useRef<Zone | null>(null);

  const appearance = { skinTone: player.skinTone, outfitColor: player.outfitColor, outfit: player.outfit as any, hairStyle: player.hairStyle as any, hairColor: player.hairColor, eyeShape: player.eyeShape as any, accessory: player.accessory as any };
  const currentZone = zoneByName(player.location) ?? getZone(HUB_ID);

  const needsWarn = (before: Needs, after: Needs) => {
    const crossed = needsThatCrossedWarning(before, after);
    if (crossed.length) notify(`Attention : ${crossed.map((k) => needLabels[k]).join(", ")} en baisse !`);
  };

  // One-time correction: if a saved player's location is no longer an
  // active zone (e.g. an old save with a now-locked district), snap
  // them to the hub rather than rendering nothing.
  useEffect(() => {
    if (!zoneByName(player.location)) {
      update({ location: getZone(HUB_ID).name });
      notify("Bienvenue au Centre Ville Park.");
    }
  }, []);

  // Local movement within the current zone (WASD / joystick), only while
  // not mid-travel between zones. 2D top-down, so input axes map
  // directly onto world axes — no camera-relative rotation needed.
  useEffect(() => {
    if (pathQueue) return;
    if (!direction[0] && !direction[1]) return;
    const t = setInterval(() => {
      setPosition(([x, y]) => {
        const nx = x + direction[0] * 5;
        const ny = y + direction[1] * 5;
        return clampToZone(nx, ny, currentZone);
      });
    }, 30);
    return () => clearInterval(t);
  }, [direction, pathQueue, currentZone]);

  // Keyboard controls.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "w" || e.key === "ArrowUp") setDirection([0, -1]);
      if (e.key === "s" || e.key === "ArrowDown") setDirection([0, 1]);
      if (e.key === "a" || e.key === "ArrowLeft") setDirection([-1, 0]);
      if (e.key === "d" || e.key === "ArrowRight") setDirection([1, 0]);
    };
    const up = () => setDirection([0, 0]);
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
    };
  }, []);

  // Travel animation: step toward the next waypoint each tick. This
  // effect only moves the position — it never calls setPathQueue itself
  // (that was the StrictMode double-invoke risk flagged in the prior
  // project's review). A separate effect below, keyed off `position`,
  // decides when to advance the queue.
  useEffect(() => {
    if (!pathQueue || pathQueue.length === 0) return;
    const [tx, ty] = pathQueue[0];
    const t = setInterval(() => {
      setPosition(([x, y]) => {
        const dx = tx - x;
        const dy = ty - y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) return [tx, ty];
        const step = 6;
        return [x + (dx / dist) * step, y + (dy / dist) * step];
      });
    }, 30);
    return () => clearInterval(t);
  }, [pathQueue]);

  // Advance the waypoint queue once the position is close enough to the
  // current target — lives in its own effect, not nested inside the
  // position-updater above.
  useEffect(() => {
    if (!pathQueue || pathQueue.length === 0) return;
    const [tx, ty] = pathQueue[0];
    const dist = Math.hypot(tx - position[0], ty - position[1]);
    if (dist < 4) {
      setPathQueue((q) => (q && q.length ? q.slice(1) : null));
    }
  }, [position, pathQueue]);

  // When the waypoint queue empties, finalize arrival.
  useEffect(() => {
    if (pathQueue && pathQueue.length === 0) {
      setPathQueue(null);
      const dest = travelTarget.current;
      if (dest) {
        const before: Needs = { hunger: player.hunger, energy: player.energy, fun: player.fun, social: player.social, hygiene: player.hygiene };
        const after: Needs = { ...before, energy: Math.max(0, player.energy - 2) };
        update({ location: dest.name, energy: after.energy });
        needsWarn(before, after);
        setArrivedAt(dest);
        notify(`Bienvenue à ${dest.name}.`);
        travelTarget.current = null;
      }
    }
  }, [pathQueue]);

  useEffect(() => {
    if (isDemo || !supabaseId) return;
    const t = setTimeout(() => heartbeat(supabaseId, player.location, position), 420);
    return () => clearTimeout(t);
  }, [position, player.location, supabaseId, isDemo]);

  useEffect(() => {
    if (!action) return;
    if (action.left <= 0) {
      finishAction(action.name);
      setCelebrate(true);
      const t = setTimeout(() => {
        setAction(null);
        setCelebrate(false);
      }, 1400);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setAction({ ...action, left: action.left - 1 }), 1000);
    return () => clearTimeout(t);
  }, [action?.left]);

  const finishAction = (name: string) => {
    const before: Needs = { hunger: player.hunger, energy: player.energy, fun: player.fun, social: player.social, hygiene: player.hygiene };
    if (name === "Travailler") {
      const salary = getJobSalary(player.job);
      earn(salary);
      const after: Needs = { ...before, energy: Math.max(0, player.energy - 12), hunger: Math.max(0, player.hunger - 8) };
      update({ energy: after.energy, hunger: after.hunger, xp: player.xp + 25 });
      needsWarn(before, after);
      notify(`Shift terminé. +${money(salary)}.`);
    }
    if (name === "Manger") {
      const after: Needs = { ...before, hunger: Math.min(100, player.hunger + 28) };
      update({ hunger: after.hunger });
      needsWarn(before, after);
      notify("Café Touba et fataya. +28 faim.");
    }
    if (name === "Dormir") {
      const after: Needs = { ...before, energy: Math.min(100, player.energy + 30) };
      update({ energy: after.energy });
      needsWarn(before, after);
      notify("Repos terminé. +30 énergie.");
    }
    if (name === "Explorer") {
      const outcome = randomExploreOutcome();
      const after: Needs = {
        ...before,
        fun: Math.max(0, Math.min(100, player.fun + outcome.funDelta)),
        energy: Math.max(0, Math.min(100, player.energy + outcome.energyDelta)),
      };
      update({ fun: after.fun, energy: after.energy, xp: player.xp + outcome.xpDelta });
      needsWarn(before, after);
      notify(outcome.message);
    }
  };

  const begin = (name: string, cost: number) => {
    if (cost && !spend(cost)) return;
    setAction({ name, left: name === "Travailler" ? 8 : 5, total: name === "Travailler" ? 8 : 5 });
  };

  const travelTo = (zoneName: string) => {
    // Ignore retargeting while a trip is already in progress — the
    // prior project's review caught this: starting a new path from the
    // stale `currentZone` while actually mid-trip would cross open
    // map space.
    if (pathQueue) return;
    const dest = ZONES.find((z) => z.name === zoneName);
    if (!dest) return;
    if (dest.id === currentZone.id) {
      setMapOpen(false);
      setArrivedAt(dest);
      return;
    }
    setMapOpen(false);
    setArrivedAt(null);
    travelTarget.current = dest;
    setPathQueue(travelPath(currentZone.id, dest.id));
  };

  const onLockedClick = (districtName: string) => {
    setMapOpen(false);
    notify(`${districtName} — Bientôt disponible !`);
  };

  const playersHere = onlinePlayers.filter(
    (p) => p.location_name === player.location && p.id !== supabaseId,
  );

  const traveling = pathQueue ? travelTarget.current?.name ?? null : null;

  return (
    <main className="relative h-[100dvh] overflow-hidden bg-[#d5a866] text-white">
      <div className="absolute inset-0">
        <Scene
          appearance={appearance}
          playerPosition={position}
          walking={!!(direction[0] || direction[1]) || !!pathQueue}
          onlinePlayers={playersHere}
          onZoneClick={travelTo}
          onLockedClick={onLockedClick}
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-44 bg-gradient-to-b from-[#1d1712]/70 to-transparent" />

      <TopHud player={player} location={currentZone.name} onProfile={() => setProfile(true)} />
      <div className="absolute left-3 top-24 z-30 hidden md:block">
        <CulturalEventsHud />
      </div>
      <div className="absolute right-3 top-24 z-30 rounded-full border border-white/20 bg-[#2d2924]/82 px-3 py-2 text-xs font-bold backdrop-blur-xl">
        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#4ce388]" />
        {isDemo ? "Mode aperçu" : `${onlinePlayers.length} en ligne`}
      </div>

      <QuickRail onMap={() => setMapOpen(true)} onProfile={() => setProfile(true)} />
      <Joystick direction={direction} setDirection={setDirection} />
      <NeedsHud player={player} />
      <Minimap current={currentZone.id} onTravel={travelTo} onLocked={onLockedClick} />
      <DailyBonus />

      <AnimatePresence>
        {traveling && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-x-0 top-36 z-[65] flex justify-center"
          >
            <span className="rounded-full border border-white/20 bg-[#241b14]/90 px-4 py-2 text-xs font-bold">
              En route vers {traveling}…
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mapOpen && (
          <TravelMap
            current={currentZone.id}
            onClose={() => setMapOpen(false)}
            onTravel={travelTo}
            onLocked={onLockedClick}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {arrivedAt && !pathQueue && (
          <ActionPanel
            zone={arrivedAt}
            active={action}
            peopleHere={playersHere.length + 1}
            onClose={() => setArrivedAt(null)}
            onBegin={begin}
          />
        )}
      </AnimatePresence>
      {/* Persistent reopen button: once the action panel is closed and
          the player isn't mid-travel, there must still be a visible way
          back in — the prior project's review flagged this as a
          dead-end once the user closed the panel with X. */}
      {!arrivedAt && !pathQueue && (
        <button
          onClick={() => setArrivedAt(currentZone)}
          className="absolute bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#ffd02d] px-5 py-3 text-sm font-black text-[#24180f] shadow-[0_12px_30px_#d889253b] md:bottom-28"
        >
          {currentZone.name}
        </button>
      )}
      <AnimatePresence>{profile && <Profile onClose={() => setProfile(false)} />}</AnimatePresence>
      {celebrate && <Celebration />}
    </main>
  );
}

function TopHud({ player, location, onProfile }: { player: any; location: string; onProfile: () => void }) {
  return (
    <header className="absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-2 p-3 md:gap-3 md:p-5">
      <button
        onClick={onProfile}
        className="flex min-w-0 items-center gap-2 rounded-2xl border border-white/20 bg-[#302a24]/88 p-2 pr-3 shadow-2xl backdrop-blur-xl md:gap-3 md:pr-4"
      >
        <Avatar appearance={{ skinTone: player.skinTone, outfitColor: player.outfitColor, hairStyle: player.hairStyle as any, hairColor: player.hairColor }} size={32} />
        <span className="min-w-0 text-left">
          <b className="block truncate text-sm">{player.username}</b>
          <small className="block truncate text-white/60">
            Niv. {Math.floor(player.xp / 150) + 1} · {location}
          </small>
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-3">
        <div className="rounded-2xl border border-white/20 bg-[#302a24]/90 px-3 py-3 shadow-2xl backdrop-blur-xl md:px-4">
          <span className="flex items-center gap-2 whitespace-nowrap text-sm text-[#ffd34d] md:text-base">
            <Coins size={22} weight="fill" />
            <b className="num">{money(player.balance)}</b>
            <Link href="/topup" className="grid h-7 w-7 place-items-center rounded-lg bg-[#ffd34d] text-black">
              +
            </Link>
          </span>
        </div>
      </div>
    </header>
  );
}

function QuickRail({ onMap, onProfile }: { onMap: () => void; onProfile: () => void }) {
  return (
    <nav className="absolute bottom-28 right-3 z-40 flex flex-col gap-2 md:bottom-32 md:right-5">
      {[["🗺️", onMap, "Carte"], ["☆", onProfile, "Profil"]].map(([icon, fn, label]: any) => (
        <button
          key={label}
          onClick={fn}
          aria-label={label}
          className="grid h-13 w-13 place-items-center rounded-2xl border border-white/25 bg-[#2c2924]/88 text-2xl shadow-xl backdrop-blur-xl transition hover:-translate-y-1 hover:bg-[#ffd02d] hover:text-black md:h-14 md:w-14"
        >
          {icon}
        </button>
      ))}
    </nav>
  );
}

function Joystick({ direction, setDirection }: { direction: [number, number]; setDirection: (d: [number, number]) => void }) {
  const bind = (d: [number, number]) => ({
    onPointerDown: () => setDirection(d),
    onPointerUp: () => setDirection([0, 0]),
    onPointerLeave: () => setDirection([0, 0]),
  });
  return (
    <div className="absolute bottom-24 left-4 z-40 grid h-32 w-32 touch-none place-items-center rounded-full border-2 border-white/35 bg-black/25 shadow-2xl backdrop-blur-sm md:bottom-28 md:left-8 md:h-36 md:w-36">
      <div className="grid grid-cols-3 grid-rows-3 gap-1">
        <span />
        <button aria-label="Avancer" {...bind([0, -1])}>▲</button>
        <span />
        <button aria-label="Gauche" {...bind([-1, 0])}>◀</button>
        <span className={`h-12 w-12 rounded-full border border-white/40 bg-white/45 shadow-inner ${direction[0] || direction[1] ? "scale-90" : ""}`} />
        <button aria-label="Droite" {...bind([1, 0])}>▶</button>
        <span />
        <button aria-label="Reculer" {...bind([0, 1])}>▼</button>
      </div>
    </div>
  );
}

function NeedsHud({ player }: { player: any }) {
  return (
    <footer className="absolute inset-x-2 bottom-2 z-[70] rounded-2xl border border-white/20 bg-[#302a24]/92 p-2 shadow-2xl backdrop-blur-xl md:left-1/2 md:right-auto md:w-[min(760px,70vw)] md:-translate-x-1/2 md:p-3">
      <div className="grid grid-cols-5 gap-2 md:gap-5">
        {needs.map(([emoji, key, label]) => {
          const v = player[key];
          const low = v < 20;
          const color = low ? "#ef5347" : v > 75 ? "#50cf75" : "#f3b942";
          return (
            <div key={key}>
              <div className="mb-1 flex items-center gap-1">
                <span>{emoji}</span>
                <span className="hidden text-[10px] font-bold sm:block">{label}</span>
                <b className="ml-auto text-[9px]">{v}%</b>
              </div>
              <div className={`h-1.5 overflow-hidden rounded-full bg-black/35 ${low ? "animate-pulse" : ""}`}>
                <motion.div
                  animate={{ width: `${v}%` }}
                  transition={{ type: "spring", stiffness: 80, damping: 18 }}
                  className="h-full rounded-full"
                  style={{ background: color, boxShadow: `0 0 10px ${color}` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </footer>
  );
}

function Minimap({
  current,
  onTravel,
  onLocked,
}: {
  current: string;
  onTravel: (name: string) => void;
  onLocked: (name: string) => void;
}) {
  return (
    <div className="absolute bottom-28 right-20 z-40 grid h-20 w-20 grid-cols-3 gap-1 rounded-2xl border border-white/20 bg-[#241b14]/88 p-2 backdrop-blur-xl md:bottom-32 md:right-24">
      {ZONES.map((z) => (
        <button
          key={z.id}
          onClick={() => onTravel(z.name)}
          aria-label={z.name}
          className="h-full w-full rounded-full"
          style={{
            background: z.color,
            outline: z.id === current ? "2px solid #ffd02d" : "none",
          }}
        />
      ))}
      {LOCKED_DISTRICTS.slice(0, 3).map((d) => (
        <button
          key={d.name}
          onClick={() => onLocked(d.name)}
          aria-label={d.name}
          className="h-full w-full rounded-full opacity-40"
          style={{ background: d.color }}
        />
      ))}
    </div>
  );
}

function TravelMap({
  current,
  onClose,
  onTravel,
  onLocked,
}: {
  current: string;
  onClose: () => void;
  onTravel: (name: string) => void;
  onLocked: (name: string) => void;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className="absolute inset-3 z-[60] overflow-hidden rounded-[2rem] border border-white/20 bg-[#241b14]/94 p-5 shadow-2xl backdrop-blur-2xl md:inset-10"
    >
      <button onClick={onClose} className="absolute right-5 top-5 z-10 rounded-xl bg-white/10 p-2">
        <X />
      </button>
      <p className="text-sm font-bold text-[#ffd02d]">SE DÉPLACER · GRATUIT</p>
      <h2 className="text-4xl font-black tracking-[-.04em]">Carte de Dakar</h2>
      <div className="relative mt-5 h-[calc(100%-6rem)] overflow-y-auto rounded-3xl bg-[#1b140e] p-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {ZONES.map((z) => (
            <button
              key={z.id}
              onClick={() => onTravel(z.name)}
              className={`rounded-2xl border p-3 text-left shadow-xl transition hover:-translate-y-1 ${
                z.name === current ? "border-[#ffd02d] bg-[#2b211a] text-white" : "border-white/50 bg-[#fff4dd]/95 text-[#281c14]"
              }`}
            >
              <b className="block">{z.name}</b>
              <small className="opacity-60">{z.name === current ? "Tu es ici" : "Voyager · Gratuit"}</small>
            </button>
          ))}
          {LOCKED_DISTRICTS.map((d) => (
            <button
              key={d.name}
              onClick={() => onLocked(d.name)}
              className="rounded-2xl border border-white/20 bg-[#2a211a]/70 p-3 text-left opacity-60"
            >
              <b className="block">🔒 {d.name}</b>
              <small className="opacity-60">Bientôt disponible</small>
            </button>
          ))}
        </div>
      </div>
    </motion.section>
  );
}

function ActionPanel({
  zone,
  active,
  peopleHere,
  onClose,
  onBegin,
}: {
  zone: Zone;
  active: { name: string; left: number; total: number } | null;
  peopleHere: number;
  onClose: () => void;
  onBegin: (name: string, cost: number) => void;
}) {
  const { player } = useGame();
  const salary = getJobSalary(player.job);
  const actions = [
    [Briefcase, "Travailler", `+${money(salary)}`, 0, "#f5bd35"],
    [ForkKnife, "Manger", "1 500", 1500, "#ef6f4b"],
    [Bed, "Dormir", "Gratuit", 0, "#7d72cc"],
    [Compass, "Explorer", "Gratuit", 0, "#37a7b1"],
  ] as const;
  return (
    <motion.aside
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 250, damping: 28 }}
      className="absolute inset-x-0 bottom-0 z-50 max-h-[72dvh] overflow-y-auto rounded-t-[2rem] border-t border-white/25 bg-[#261f19]/92 p-4 pb-24 shadow-[0_-24px_80px_#261207] backdrop-blur-2xl md:left-1/2 md:max-w-3xl md:-translate-x-1/2"
    >
      <div className="mx-auto h-1 w-12 rounded-full bg-white/30" />
      <button onClick={onClose} className="absolute right-4 top-4 rounded-xl bg-white/10 p-2">
        <X />
      </button>
      <div className="mt-4">
        <p className="text-xs font-black text-[#ffd34d]">TU ES À</p>
        <h2 className="text-3xl font-black">{zone.name}</h2>
        <p className="text-sm text-white/60">{zone.description}</p>
      </div>
      {active ? (
        <div className="mt-5 rounded-2xl bg-black/25 p-4">
          <div className="flex justify-between">
            <b>{active.name}</b>
            <b className="num text-3xl text-[#ffd34d]">00:{String(active.left).padStart(2, "0")}</b>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <motion.div animate={{ width: `${((active.total - active.left) / active.total) * 100}%` }} className="h-full bg-[#ffd34d]" />
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2 md:grid-cols-4">
            {actions.map(([Icon, name, cost, value, color]) => (
              <button
                key={name}
                onClick={() => onBegin(name, value)}
                className="rounded-2xl bg-white/8 p-3 text-left transition hover:-translate-y-1 hover:bg-white/15 active:scale-[.98]"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl text-black" style={{ background: color }}>
                  <Icon size={21} weight="fill" />
                </span>
                <b className="mt-2 block text-xs">{name}</b>
                <small className="text-[9px] text-white/45">{cost}</small>
              </button>
            ))}
            <Link
              href="/shop"
              className="rounded-2xl bg-white/8 p-3 text-left transition hover:-translate-y-1 hover:bg-white/15 active:scale-[.98]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#37a7b1] text-black">
                <ShoppingBagOpen size={21} weight="fill" />
              </span>
              <b className="mt-2 block text-xs">Boutique</b>
              <small className="text-[9px] text-white/45">Ouvrir</small>
            </Link>
            <Link
              href="/chat"
              className="rounded-2xl bg-white/8 p-3 text-left transition hover:-translate-y-1 hover:bg-white/15 active:scale-[.98]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#4bbd72] text-black">
                <ChatCircleDots size={21} weight="fill" />
              </span>
              <b className="mt-2 block text-xs">Chat</b>
              <small className="text-[9px] text-white/45">Ouvrir</small>
            </Link>
          </div>
          <div className="mt-3">
            <VoiceRoom location={zone.name} peopleHere={peopleHere} />
          </div>
        </>
      )}
    </motion.aside>
  );
}

function Profile({ onClose }: { onClose: () => void }) {
  const { player } = useGame();
  return (
    <>
      <motion.button onClick={onClose} className="absolute inset-0 z-50 bg-black/45" />
      <motion.aside
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        className="absolute inset-y-0 left-0 z-[60] w-[min(88vw,380px)] bg-[#2b2018]/96 p-5 backdrop-blur-xl"
      >
        <button onClick={onClose} className="absolute right-4 top-4 p-2">
          <X />
        </button>
        <Avatar
          appearance={{ skinTone: player.skinTone, outfitColor: player.outfitColor, hairStyle: player.hairStyle as any, hairColor: player.hairColor, eyeShape: player.eyeShape as any, accessory: player.accessory as any }}
          size={120}
        />
        <h2 className="mt-4 text-3xl font-black">{player.username}</h2>
        <p className="text-white/50">
          {player.job} · {player.background}
        </p>
        <div className="mt-6 rounded-2xl bg-[#ffd34d] p-4 text-black">
          <Coins weight="fill" />
          <b className="mt-2 block">{money(player.balance)}</b>
        </div>
        <p className="mt-4 text-sm text-white/60">
          {player.days} jour à Dakar · {player.achievements.length} succès
        </p>
      </motion.aside>
    </>
  );
}

function Celebration() {
  return (
    <div className="pointer-events-none absolute inset-0 z-[80] overflow-hidden">
      {Array.from({ length: 30 }).map((_, i) => (
        <span
          key={i}
          className="absolute -top-4 h-3 w-2"
          style={{
            left: `${(i * 37) % 100}%`,
            background: ["#ffd34d", "#ef6f4b", "#4bbd72", "#39a7b4"][i % 4],
            animation: `confetti-fall ${0.8 + (i % 5) * 0.12}s ease-out forwards`,
          }}
        />
      ))}
      <motion.div
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="absolute left-1/2 top-1/3 -translate-x-1/2 rounded-3xl bg-[#ffd34d] px-7 py-5 text-center text-black shadow-[0_0_80px_#ffd34d]"
      >
        <b className="text-2xl">Jërejëf</b>
        <small className="block">Action terminée</small>
      </motion.div>
    </div>
  );
}

function WorldLoading() {
  return (
    <div className="grid h-full w-full place-items-center bg-[linear-gradient(#e6ad68,#3a594b)] text-[#2d1c12]">
      <div className="text-center">
        <b className="text-3xl">DAKARLIFE</b>
        <p className="mt-2 text-sm font-bold">Le monde se réveille...</p>
      </div>
    </div>
  );
}
```

Note: the old `Avatar` helper function (a small colored-div stand-in) that
lived at the bottom of `game-world-3d.tsx` is gone entirely, replaced by
the real import from `@/components/avatar/avatar`. There is no longer a
name collision to worry about — the import shadows nothing since the
local helper no longer exists.

- [ ] **Step 3: Update `app/game/page.tsx`**

Replace:

```tsx
const GameWorld3D = dynamic(() => import("@/components/game-world-3d").then((m) => m.GameWorld3D), { ssr: false });
```

with:

```tsx
const GameWorld = dynamic(() => import("@/components/game-world").then((m) => m.GameWorld), { ssr: false });
```

and replace the JSX usage:

```tsx
return player.joined ? <GameWorld3D /> : <CharacterCreationV2 />;
```

with:

```tsx
return player.joined ? <GameWorld /> : <CharacterCreationV2 />;
```

- [ ] **Step 4: Verify**

Run: `npm run build`

Expected: build succeeds with no TypeScript errors, and no references to
`World6`, `ZoneId`... wait, `ZoneId` itself is fine (that's the new
type); check specifically for zero remaining references to
`game-world-3d`, `GameWorld3D`, `World6`, `world-data`, or
`@/components/world/` anywhere in the codebase:

```bash
grep -rn "game-world-3d\|GameWorld3D\|World6\|world-data\|components/world/" --include="*.tsx" --include="*.ts" app components lib
```

Expected: no output. If anything matches, fix that import before
continuing — do not leave a dangling reference.

Then run `npm run dev`, open `/game` with a character already created (or
create one), and manually verify:
- The 6 zones render as colored illustrated blobs connected by roads,
  with cars driving along two of the roads, plus dim locked markers at
  the map's edges.
- WASD/arrow keys and the joystick move the character within the current
  zone's bounds and stop at its edge, with no diagonal-rotation mismatch
  (2D, so input should feel directly correct — this is the check that
  replaces the 3D project's camera-rotation verification, which no
  longer applies).
- Clicking a different zone (in the map itself, the minimap, or the full
  map modal) walks the character there automatically along the road,
  shows "En route vers…", and opens the action panel with that zone's
  name on arrival, landing at a `spawn` point clear of that zone's
  decorative props (confirm visually for Centre Ville Park and Grand
  Théâtre specifically, since the original 3D project's review caught a
  spawn-inside-geometry bug at Grand Théâtre).
- Tapping a second zone while already mid-travel to a first one does
  nothing (confirms the retarget-while-traveling fix).
- Clicking a locked/dim marker shows a toast and does not move the
  character.
- The action panel's "Travailler" button shows the player's actual job's
  salary.
- Doing "Travailler" (which drops energy by 12 and hunger by 8) when a
  need is close to the 20% threshold produces a warning toast
  immediately, not only after the next 60-second decay tick (confirms
  the action-triggered-warning fix).
- Closing the action panel with X, then confirming the persistent
  "zone name" button reappears and reopens the panel (confirms the
  reopen-panel fix).
- Pinch-zoom (or mouse wheel) changes the map's zoom level within a
  reasonable range and doesn't break panning afterward.

- [ ] **Step 5: Commit**

```bash
git add components/game-world.tsx app/game/page.tsx
git commit -m "feat: rewrite game world orchestrator for the 2D map, with 4 logic fixes carried forward from the 3D project's review"
```

---

### Task 13: Character creation wizard rewrite

**Files:**
- Modify: `components/character-creation-v2.tsx` (full rewrite of step
  structure and preview; the exported function name `CharacterCreationV2`
  stays the same since `app/game/page.tsx` imports it unchanged)

**Interfaces:**
- Consumes: `Avatar`, `AvatarAppearance` from `@/components/avatar/avatar`.
- Produces: `CharacterCreationV2` component (same export name/signature —
  no props, same as before).

- [ ] **Step 1: Replace the entire content of `components/character-creation-v2.tsx`**

```tsx
"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "./game-provider";
import { Avatar, type AvatarAppearance } from "@/components/avatar/avatar";
import {
  ArrowRight,
  Briefcase,
  CheckCircle,
  MapPin,
  Sparkle,
  UserCircle,
  UsersThree,
} from "./icons";

const tones = ["#49271a", "#70402b", "#9b5e3c", "#c98761", "#e7ae84"];
const hairStyles = [
  ["afro", "Afro"],
  ["braids", "Tresses"],
  ["short", "Court"],
  ["dreads", "Dreads"],
  ["bald", "Chauve"],
] as const;
const hairColors = ["#120b08", "#3d2414", "#7a2a1d", "#c99a3e", "#9a9a9a"];
const eyeShapes = [
  ["round", "Ronds"],
  ["almond", "Amande"],
] as const;
const accessories = [["none","Aucun"],["glasses","Lunettes"],["chain","Chaîne"],["cap","Casquette"],["earrings","Boucles"]] as const;
const outfits = [
  ["streetwear", "Streetwear"],
  ["boubou", "Boubou traditionnel"],
  ["business", "Business"],
  ["sport", "Sport"],
] as const;
const outfitColors = ["#2d6a4f", "#e8a045", "#d9724a", "#2a4a6a", "#f5e6d3", "#1a140d"];
const jobs = [
  { name: "Vendeur ambulant", salary: "4 500 VCFA", desc: "Vends dans les rues. Aucun diplôme demandé." },
  { name: "Pêcheur", salary: "7 200 VCFA", desc: "Pars tôt de Yoff et ramène la prise du jour." },
  { name: "Chauffeur", salary: "8 500 VCFA", desc: "Connais les raccourcis et transporte les Dakarois." },
];
const backgrounds = [
  { name: "Fils de riche", balance: 500000, icon: "👑", desc: "Un réseau solide et un compte bien garni." },
  { name: "Classe moyenne", balance: 100000, icon: "🏠", desc: "Un départ stable, mais chaque franc compte." },
  { name: "Talibé", balance: 10000, icon: "🤲", desc: "Tu pars de rien. Les joueurs t'offrent un bonus de teranga." },
];
const neighborhoods = [
  { name: "Centre Ville Park", vibe: "Le parc central ou tout Dakar se retrouve", color: "#2d6a4f" },
  { name: "Sandaga", vibe: "Commerce, foule et bonnes affaires", color: "#e8b52d" },
  { name: "Plateau", vibe: "Bureaux, banques et grandes ambitions", color: "#d9783e" },
  { name: "Almadies", vibe: "Océan, restaurants et nuits animées", color: "#c9573f" },
  { name: "Yoff", vibe: "Plage, pêche et traditions léboues", color: "#3e9dad" },
  { name: "Grand Theatre", vibe: "Lumieres, scene et soirees animees", color: "#b96291" },
];

const STEP_LABELS = [
  "Ton nom", "Ton identité", "Ton teint", "Ta coiffure", "Ta couleur",
  "Tes yeux", "Tes accessoires", "Ta tenue", "Sa couleur", "Ton métier",
  "Ton histoire", "Ton quartier",
];
const LAST_STEP = STEP_LABELS.length - 1;

export function CharacterCreationV2() {
  const { update } = useGame();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [gender, setGender] = useState("Femme");
  const [tone, setTone] = useState(tones[2]);
  const [hairStyle, setHairStyle] = useState<AvatarAppearance["hairStyle"]>("short");
  const [hairColor, setHairColor] = useState(hairColors[0]);
  const [eyeShape, setEyeShape] = useState<AvatarAppearance["eyeShape"]>("round");
  const [accessory, setAccessory] = useState<AvatarAppearance["accessory"]>("none");
  const [outfit, setOutfit] = useState<AvatarAppearance["outfit"]>("streetwear");
  const [outfitColor, setOutfitColor] = useState(outfitColors[0]);
  const [job, setJob] = useState("Vendeur ambulant");
  const [background, setBackground] = useState("Classe moyenne");
  const [hood, setHood] = useState("Centre Ville Park");

  const appearance: AvatarAppearance = { skinTone: tone, hairStyle, hairColor, eyeShape, accessory, outfit, outfitColor };

  const next = () => setStep((x) => Math.min(LAST_STEP, x + 1));
  const start = () =>
    update({
      username: name.trim(),
      gender,
      skinTone: tone,
      hairStyle,
      hairColor,
      eyeShape,
      accessory,
      outfit,
      outfitColor,
      location: hood,
      job,
      background,
      balance: backgrounds.find((x) => x.name === background)?.balance ?? 100000,
      sympathyBonus: background === "Talibé",
      joined: true,
      introSeen: false,
      homeVisited: false,
    });

  return (
    <main className="relative min-h-[100dvh] overflow-hidden bg-[#1a0f0a] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_8%,#b84e29_0%,transparent_30%),radial-gradient(circle_at_0%_92%,#196044_0%,transparent_38%)]" />
      <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(#f7d77b_1px,transparent_1px)] [background-size:22px_22px]" />
      <div className="relative mx-auto flex min-h-[100dvh] max-w-5xl flex-col px-4 py-5 md:px-8 md:py-8">
        <header className="flex items-center justify-between">
          <b className="text-xl font-black tracking-[-.06em] md:text-2xl">
            DAKAR<span className="text-[#e8a045]">LIFE</span>
          </b>
          <span className="text-xs font-bold text-white/55">CRÉE TON PERSONNAGE</span>
        </header>
        <nav className="mt-5 grid grid-cols-12 gap-1">
          {STEP_LABELS.map((_, i) => (
            <div key={i} className={`h-1 rounded-full transition-colors ${i <= step ? "bg-[#e8a045]" : "bg-white/10"}`} />
          ))}
        </nav>
        <section className="my-auto py-7">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <Step key="name" eyebrow="Naka nga def ?" title="Comment tu t'appelles?">
                <p className="mt-3 max-w-md text-white/55">Choisis le nom que Dakar retiendra.</p>
                <input
                  autoFocus
                  value={name}
                  maxLength={18}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && name.trim() && next()}
                  placeholder="Awa, Pape, Ndeye..."
                  className="focus-ring mt-8 w-full rounded-2xl border-2 border-white/15 bg-white/8 px-5 py-5 text-xl font-black placeholder:text-white/25 md:text-2xl"
                />
              </Step>
            )}
            {step === 1 && (
              <Step key="gender" eyebrow="À ton image" title="Choisis ton genre">
                <div className="mt-8 grid grid-cols-3 gap-3">
                  {[["Femme", UserCircle], ["Homme", UserCircle], ["Libre", UsersThree]].map(([x, I]: any) => (
                    <button
                      key={x}
                      onClick={() => setGender(x)}
                      className={`focus-ring rounded-3xl p-5 text-center transition hover:-translate-y-1 ${gender === x ? "bg-[#e8a045] text-black" : "bg-white/8"}`}
                    >
                      <I size={44} weight="duotone" className="mx-auto" />
                      <b className="mt-3 block">{x}</b>
                    </button>
                  ))}
                </div>
              </Step>
            )}
            {step === 2 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Ton teint" appearance={appearance}>
                <div className="flex flex-wrap gap-3">
                  {tones.map((x, i) => (
                    <button
                      key={x}
                      onClick={() => setTone(x)}
                      aria-label={`Teint ${i + 1}`}
                      className={`focus-ring relative h-14 w-14 rounded-full border-4 transition hover:scale-110 ${tone === x ? "border-[#e8a045] scale-110" : "border-white/10"}`}
                      style={{ background: x }}
                    >
                      {tone === x && <CheckCircle size={18} weight="fill" className="absolute -bottom-1 -right-1 rounded-full bg-black text-[#e8a045]" />}
                    </button>
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 3 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Ta coiffure" appearance={appearance}>
                <div className="grid grid-cols-3 gap-2">
                  {hairStyles.map(([v, label]) => (
                    <button key={v} onClick={() => setHairStyle(v)} className={`focus-ring rounded-xl px-3 py-4 text-sm font-bold transition ${hairStyle === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 4 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Couleur des cheveux" appearance={appearance}>
                <div className="flex flex-wrap gap-3">
                  {hairColors.map((c) => (
                    <button key={c} onClick={() => setHairColor(c)} aria-label={`Couleur ${c}`} className={`focus-ring h-11 w-11 rounded-full border-4 transition hover:scale-110 ${hairColor === c ? "border-[#e8a045] scale-110" : "border-white/10"}`} style={{ background: c }} />
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 5 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Forme des yeux" appearance={appearance}>
                <div className="grid grid-cols-2 gap-2">
                  {eyeShapes.map(([v, label]) => (
                    <button key={v} onClick={() => setEyeShape(v)} className={`focus-ring rounded-xl px-3 py-4 text-sm font-bold transition ${eyeShape === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 6 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Tes accessoires" appearance={appearance}>
                <div className="grid grid-cols-3 gap-2">
                  {accessories.map(([v, label]) => (
                    <button key={v} onClick={() => setAccessory(v)} className={`focus-ring rounded-xl px-2 py-4 text-xs font-bold transition ${accessory === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 7 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Ta tenue" appearance={appearance}>
                <div className="grid grid-cols-2 gap-2">
                  {outfits.map(([v, label]) => (
                    <button key={v} onClick={() => setOutfit(v)} className={`focus-ring rounded-xl px-3 py-4 text-sm font-bold transition ${outfit === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 8 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Couleur de la tenue" appearance={appearance}>
                <div className="flex flex-wrap gap-3">
                  {outfitColors.map((c) => (
                    <button key={c} onClick={() => setOutfitColor(c)} aria-label={`Couleur ${c}`} className={`focus-ring h-11 w-11 rounded-full border-4 transition hover:scale-110 ${outfitColor === c ? "border-[#e8a045] scale-110" : "border-white/10"}`} style={{ background: c }} />
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 9 && (
              <Step key="job" eyebrow="Liggéey moy teranga" title="Ton premier métier">
                <div className="mt-7 grid gap-3">
                  {jobs.map((x) => (
                    <button key={x.name} onClick={() => setJob(x.name)} className={`focus-ring grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl p-4 text-left transition hover:-translate-y-1 ${job === x.name ? "bg-[#eb6b47]" : "bg-white/8"}`}>
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-black/20">
                        <Briefcase size={23} weight="fill" />
                      </span>
                      <span>
                        <b className="block text-lg">{x.name}</b>
                        <small className="text-white/55">{x.desc}</small>
                      </span>
                      <b className="text-right text-xs text-[#f0c178]">
                        {x.salary}
                        <small className="block font-normal text-white/45">par shift</small>
                      </b>
                    </button>
                  ))}
                </div>
              </Step>
            )}
            {step === 10 && (
              <Step key="background" eyebrow="Chaque vie a son départ" title="Choisis ton histoire">
                <div className="mt-7 grid gap-3">
                  {backgrounds.map((x) => (
                    <button key={x.name} onClick={() => setBackground(x.name)} className={`focus-ring grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl p-4 text-left transition hover:-translate-y-1 ${background === x.name ? "bg-[#e8a045] text-black" : "bg-white/8"}`}>
                      <span className="text-3xl">{x.icon}</span>
                      <span>
                        <b className="block text-lg">{x.name}</b>
                        <small className={background === x.name ? "text-black/55" : "text-white/55"}>{x.desc}</small>
                      </span>
                      <b className="num text-right text-sm">
                        {new Intl.NumberFormat("fr-FR").format(x.balance)}
                        <small className="block text-[10px] font-normal">VCFA</small>
                      </b>
                    </button>
                  ))}
                </div>
              </Step>
            )}
            {step === 11 && (
              <Step key="hood" eyebrow="Ton premier chez-toi" title="Où commence ton histoire?">
                <div className="mt-7 grid max-h-[46dvh] gap-3 overflow-y-auto pr-1 hide-scroll sm:grid-cols-2 md:max-h-[50dvh]">
                  {neighborhoods.map((x) => (
                    <button key={x.name} onClick={() => setHood(x.name)} className={`focus-ring flex items-start gap-4 rounded-2xl p-4 text-left transition hover:-translate-y-1 ${hood === x.name ? "bg-white text-black" : "bg-white/8"}`}>
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-black" style={{ background: x.color }}>
                        <MapPin size={22} weight="fill" />
                      </span>
                      <span>
                        <b className="block text-lg">{x.name}</b>
                        <small className={hood === x.name ? "text-black/55" : "text-white/45"}>{x.vibe}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </Step>
            )}
          </AnimatePresence>
        </section>
        <footer className="flex items-center gap-3">
          {step > 0 && (
            <button onClick={() => setStep((x) => x - 1)} className="focus-ring rounded-2xl bg-white/8 px-5 py-4 font-bold">
              Retour
            </button>
          )}
          {step < LAST_STEP ? (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              disabled={step === 0 && !name.trim()}
              onClick={next}
              className="focus-ring ml-auto flex items-center gap-3 rounded-2xl bg-[#e8a045] px-7 py-4 text-lg font-black text-black disabled:opacity-30"
            >
              Continuer <ArrowRight weight="bold" />
            </motion.button>
          ) : (
            <motion.button
              animate={{ boxShadow: ["0 0 0 #e8a04500", "0 0 42px #e8a04577", "0 0 0 #e8a04500"] }}
              transition={{ repeat: Infinity, duration: 2 }}
              whileTap={{ scale: 0.96 }}
              onClick={start}
              className="focus-ring ml-auto flex items-center gap-3 rounded-2xl bg-[#e8a045] px-6 py-4 text-lg font-black text-black"
            >
              <Sparkle weight="fill" /> Commencer ma vie à Dakar
            </motion.button>
          )}
        </footer>
      </div>
    </main>
  );
}

function Step({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 45 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -45 }}
      transition={{ type: "spring", damping: 24 }}
      className="mx-auto max-w-2xl"
    >
      <p className="font-bold text-[#e8a045]">{eyebrow}</p>
      <h1 className="mt-2 text-4xl font-black leading-[.95] tracking-[-.045em] md:text-6xl">{title}</h1>
      {children}
    </motion.div>
  );
}

function PreviewStep({
  eyebrow,
  title,
  appearance,
  children,
}: {
  eyebrow: string;
  title: string;
  appearance: AvatarAppearance;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 45 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -45 }}
      transition={{ type: "spring", damping: 24 }}
      className="mx-auto grid max-w-3xl items-center gap-8 md:grid-cols-[1fr_1.1fr]"
    >
      <div className="flex flex-col items-center">
        <p className="self-start font-bold text-[#e8a045]">{eyebrow}</p>
        <h1 className="mt-2 self-start text-3xl font-black leading-[.95] tracking-[-.04em] md:text-4xl">{title}</h1>
        <div className="mt-6 avatar-preview-wobble">
          <Avatar appearance={appearance} size={200} animation="idle" />
        </div>
      </div>
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6">{children}</div>
    </motion.div>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds. Then run `npm run dev`, open `/game` with no
saved character (clear `localStorage`), and manually walk all 12 steps,
confirming: the 2D Avatar preview renders on steps 2–8 and updates live
as each option is chosen, job selection (step 9) is present, and
neighborhood selection (step 11, last) completes character creation
correctly, landing on whichever zone was picked (test picking "Sandaga"
specifically — it must land you at Sandaga Market, not the hub).

- [ ] **Step 3: Commit**

```bash
git add components/character-creation-v2.tsx
git commit -m "feat: rewrite character creation wizard for the 2D Avatar system and 12-step flow"
```

---

### Task 14: Remove Three.js and delete superseded files

**Files:**
- Delete: `components/world/world-6.tsx`, `components/world/platform-base.tsx`,
  `components/world/simple-character.tsx`, `components/world/npc-wanderer.tsx`,
  `components/world/locked-district-marker.tsx`, `components/world/character-preview.tsx`,
  `components/world/platforms/centre-ville.tsx`, `components/world/platforms/plateau.tsx`,
  `components/world/platforms/sandaga.tsx`, `components/world/platforms/almadies.tsx`,
  `components/world/platforms/yoff.tsx`, `components/world/platforms/grand-theatre.tsx`,
  `lib/world-data.ts`
- Modify: `package.json` (via `npm uninstall`, not manual editing)

- [ ] **Step 1: Uninstall Three.js dependencies**

```bash
npm uninstall three @react-three/fiber @react-three/drei @types/three
```

- [ ] **Step 2: Delete the superseded 3D files**

```bash
git rm -r components/world lib/world-data.ts
```

- [ ] **Step 3: Confirm nothing still imports them**

```bash
grep -rn "@react-three\|from \"three\"\|from 'three'\|components/world\|world-data" --include="*.tsx" --include="*.ts" app components lib
```

Expected: no output. If anything matches, fix that import before
continuing.

- [ ] **Step 4: Verify**

Run: `npm run build`

Expected: build succeeds with no "module not found" errors and no
lingering Three.js chunk in the build output's route sizes (the `/game`
route's First Load JS should be noticeably smaller than it was with
Three.js bundled — a sanity signal, not a hard assertion, since exact
sizes vary).

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: remove Three.js dependencies and superseded 3D components"
```

---

### Task 15: Final full build and mobile sanity check

**Files:** none (verification only)

- [ ] **Step 1: Full clean build**

```bash
rm -rf .next
npm run build
```

Expected: build succeeds with zero errors and zero new warnings.

- [ ] **Step 2: Manual end-to-end playthrough**

Run `npm run dev`, then in a browser (resize to a narrow mobile width,
e.g. 390×844, and also test touch-emulation mode for the pinch-zoom
gesture):

- Create a new character end-to-end through all 12 wizard steps,
  confirming the Avatar preview updates live at each visual step.
- Confirm you land on Centre Ville Park (the hub) after finishing
  creation (unless a different starting neighborhood was explicitly
  picked, in which case confirm you land there instead).
- Walk around the hub with the joystick; confirm movement feels
  immediate and goes the expected screen direction (up on the joystick
  moves the avatar up on screen — no isometric mismatch is possible in a
  flat 2D map, so this should simply work).
- Travel to each of the 5 other zones at least once (via tap-to-travel on
  the map, the minimap, and the full map modal) and confirm each one's
  distinct illustrated props render (Plateau's flickering-window towers,
  Sandaga's fluttering stalls, Almadies' palms and ocean edge, Yoff's
  boats and chimney smoke, Grand Théâtre's pulsing stage lights), and
  that the player avatar lands clear of each zone's main prop (not
  inside the fountain or the theatre building).
- From any zone's action panel, do one "Travailler" and confirm the VCFA
  earned matches that job's salary, one "Manger", one "Dormir", and one
  "Explorer".
- Confirm a warning toast appears immediately when an action (not just
  the 60s decay tick) drops a need below 20%.
- Close the action panel with X, confirm the persistent zone-name button
  appears and reopens it.
- Tap a second zone while mid-travel to a first one; confirm nothing
  happens until the first trip completes.
- Open the Chat and Boutique buttons from the action panel and confirm
  both navigate correctly.
- Confirm a locked marker (either on the map or in the map modal) shows a
  "Bientôt disponible" toast and does not move the character.
- Leave the tab open for 60+ seconds and confirm a need bar visibly
  decreases without taking any action.
- Pinch-zoom (or wheel-zoom) the map and confirm it scales smoothly and
  panning still works afterward.
- Check the browser console for errors throughout.

- [ ] **Step 3: Commit (only if Steps 1–2 surfaced fixes)**

If the manual check required any code fixes, commit them now with a
specific message describing what was wrong; if no fixes were needed,
there is nothing to commit for this task.
