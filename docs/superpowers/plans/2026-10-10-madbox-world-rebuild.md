# Madbox-Style World Rebuild Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the single-street Three.js scene with a 6-platform madbox-style
island world (fixed isometric camera, simple low-poly character, free local
walking + free inter-platform travel, 15 locked "coming soon" districts on the
horizon), and close two game-logic gaps (needs decay, job-based pay) in the
same pass.

**Architecture:** A persistent `<Canvas>` (`world-6.tsx`) composes 6 platform
islands (one component file each) in one shared coordinate space, joined by a
star topology through the hub (Centre Ville Park), plus distant dimmed markers
for the remaining districts. A single low-poly `SimpleCharacter` renders the
player, NPCs, and the character-creation preview. `game-world-3d.tsx` keeps
its name (it's the existing import target of `app/game/page.tsx`) but is
rewritten as the HUD/orchestrator: travel state machine, needs HUD with
warning pulses, minimap, and the action panel (now paying job-based salaries
and triggering a new "Explorer" random-event helper).

**Tech Stack:** Next.js 15.5.4, React 19.1.1, TypeScript 5.9.3 (strict),
Three.js 0.186.1, @react-three/fiber 9.8.1, @react-three/drei 10.7.9, motion
12.23.24 (framer-motion). No test framework is installed in this repo.

**Spec:** `docs/superpowers/specs/2026-10-10-madbox-world-rebuild-design.md`

## Global Constraints

- No test framework exists (`package.json` has no jest/vitest/playwright).
  Pure-logic files (needs decay, job salary, explore outcomes, world-data
  helpers) are verified with a throwaway Node verification script (write it,
  run it with `node`, confirm the printed output matches what's stated in the
  task, then delete the script) — not a persisted test suite. Do not install
  a test framework; that's out of scope.
- Rendering/component tasks are verified with `npm run build` (per the
  spec's §15 requirement to build after each platform) plus the stated manual
  visual check.
- All new files use standard multi-line TypeScript/TSX formatting (not the
  existing codebase's dense single-line style) — new code should stay easy to
  reason about; edits to existing dense files preserve their local style
  around the touched lines to keep diffs minimal.
- Path alias `@/*` maps to the repo root (see `tsconfig.json`).
- `jobs` (name, pay, …) and `locations` (name, tone, cost, …) already exist in
  `lib/data.ts` — reuse them; do not redefine job or location data elsewhere.
- Triangle budget ≤50k total; keep each platform's prop count close to the
  spec's §8 counts (don't add extra decoration beyond what's listed).
- No new npm dependencies are needed for this plan (drei's `Instances`,
  `Instance`, `Html`, and `ContactShadows` are already available via
  `@react-three/drei`).
- **Deviation from the spec's §9 distance-based LOD:** each platform in this
  plan (Tasks 7–12) totals well under 1,000 triangles (a handful of boxes/
  cones/cylinders plus 3–5 simple characters at ~40 triangles each), so six
  platforms plus bridges and markers lands around 3–5k triangles total —
  nowhere near the 50k cap even with every platform fully detailed at once.
  Runtime LOD (dropping detail for far platforms) would add real complexity
  for zero measured benefit at this budget, so it's intentionally omitted.
  If future platforms add much denser geometry, revisit this.
- The character-creation wizard (`character-creation-v2.tsx`) keeps asking
  for `height`, `bodyBuild`, `eyeShape`, `faceShape`, and `accessory` — this
  plan does not change its steps/options. `SimpleAppearance` only uses
  `skinTone`/`outfitColor`/`hairStyle`/`hairColor`, so those other choices
  stop having a visible effect on the character model. This is the intended
  result of the spec's "keep it simple like madbox" character model, not a
  bug to fix — don't add code trying to apply height/build to the new model.

## Review Focus

- **Stale saved `player.location` pointing at a now-removed district** (e.g. a
  returning player whose save has `location: "Médina"`, which is no longer an
  active platform): must resolve to the hub, not crash or render nothing.
  Covered in Task 15.
- **Clicking the platform the player is already standing on** must reopen the
  action panel, not trigger a zero-length travel animation or a no-op with no
  feedback. Covered in Task 15.
- **`player.job` not matching any entry in `lib/data.ts`'s `jobs` list**
  (corrupted/old save, or unset): salary lookup must fall back to a real
  number, never `NaN` or `undefined` passed to `earn`. Covered in Task 3.
- **Needs already below 20% when the decay interval starts** (e.g. hunger at
  15 from a prior session restore): must NOT re-fire the warning toast every
  60s forever — only on the tick it *crosses* the threshold, not while it
  stays below it. Covered in Task 2 and Task 3's verification.
- **Removing the old "Boutique" shop button from the action panel** would
  make `/shop` unreachable from inside gameplay (the audit flagged `/shop` as
  real, working functionality) since `app/game/page.tsx` renders
  `GameWorld3D` outside any nav `Shell`. Task 15 keeps a 7th "Boutique" button
  alongside the spec's listed 6, specifically to avoid this regression.

---

### Task 1: World data module

**Files:**
- Create: `lib/world-data.ts`
- Modify: none
- Test: temporary `scripts/_verify-world-data.mjs` (deleted after use)

**Interfaces:**
- Consumes: `locations` from `lib/data.ts` (existing export: array of
  `{name, hood, type, desc, tone, cost}`).
- Produces: `Platform` type, `PLATFORMS` array, `HUB_ID`, `getPlatform(id)`,
  `platformByName(name)`, `bridgeEntry(platform)`, `travelPath(from, to)`,
  `clampToPlatform(x, z, platform)`, `LockedDistrict` type,
  `LOCKED_DISTRICTS` array. All later tasks import platform/travel/clamp
  logic from here — do not redefine platform positions anywhere else.

- [ ] **Step 1: Write `lib/world-data.ts`**

```ts
import { locations } from "./data";

export type PlatformId =
  | "centre-ville"
  | "plateau"
  | "sandaga"
  | "almadies"
  | "yoff"
  | "grand-theatre";

export type Platform = {
  id: PlatformId;
  name: string;
  position: [number, number, number];
  radius: number;
  color: string;
  accent: string;
  description: string;
};

export const PLATFORMS: Platform[] = [
  {
    id: "centre-ville",
    name: "Centre Ville Park",
    position: [0, 0, 0],
    radius: 9,
    color: "#2d6a4f",
    accent: "#e8c468",
    description: "Le parc central ou tout Dakar se retrouve.",
  },
  {
    id: "plateau",
    name: "Plateau",
    position: [-20, 0, -16],
    radius: 8,
    color: "#2b3a52",
    accent: "#8fa0b8",
    description: "Bureaux, ministeres et grandes ambitions.",
  },
  {
    id: "sandaga",
    name: "Sandaga Market",
    position: [20, 0, -16],
    radius: 8.5,
    color: "#e8a72f",
    accent: "#d14e3b",
    description: "Le grand marche, ses tissus et ses bonnes affaires.",
  },
  {
    id: "almadies",
    name: "Almadies",
    position: [-20, 0, 16],
    radius: 8,
    color: "#2f9c9a",
    accent: "#eaf4f1",
    description: "Ocean, restaurants et vie nocturne.",
  },
  {
    id: "yoff",
    name: "Yoff",
    position: [0, 0, 24],
    radius: 7,
    color: "#7a5a3c",
    accent: "#2f6a8f",
    description: "Peche, plage et traditions leboues.",
  },
  {
    id: "grand-theatre",
    name: "Grand Theatre",
    position: [20, 0, 16],
    radius: 8,
    color: "#5b3178",
    accent: "#e8c468",
    description: "Lumieres, scene et soirees animees.",
  },
];

export const HUB_ID: PlatformId = "centre-ville";

export function getPlatform(id: PlatformId): Platform {
  const found = PLATFORMS.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown platform id: ${id}`);
  return found;
}

export function platformByName(name: string): Platform | undefined {
  return PLATFORMS.find((p) => p.name === name);
}

/** Point on a platform's edge facing the hub, where its bridge meets it. */
export function bridgeEntry(platform: Platform): [number, number, number] {
  if (platform.id === HUB_ID) return platform.position;
  const hub = getPlatform(HUB_ID);
  const dx = hub.position[0] - platform.position[0];
  const dz = hub.position[2] - platform.position[2];
  const len = Math.hypot(dx, dz) || 1;
  return [
    platform.position[0] + (dx / len) * platform.radius,
    0,
    platform.position[2] + (dz / len) * platform.radius,
  ];
}

/** Waypoints to walk from one platform to another (star topology via the hub). */
export function travelPath(
  from: PlatformId,
  to: PlatformId,
): [number, number, number][] {
  if (from === to) return [];
  const fromP = getPlatform(from);
  const toP = getPlatform(to);
  if (from === HUB_ID) return [bridgeEntry(toP), toP.position];
  if (to === HUB_ID) return [bridgeEntry(fromP), toP.position];
  return [
    bridgeEntry(fromP),
    getPlatform(HUB_ID).position,
    bridgeEntry(toP),
    toP.position,
  ];
}

/** Clamp a local-movement target to stay within a platform's circular bounds. */
export function clampToPlatform(
  x: number,
  z: number,
  platform: Platform,
): [number, number] {
  const dx = x - platform.position[0];
  const dz = z - platform.position[2];
  const dist = Math.hypot(dx, dz);
  const maxDist = platform.radius - 0.6;
  if (dist <= maxDist || dist === 0) return [x, z];
  const scale = maxDist / dist;
  return [
    platform.position[0] + dx * scale,
    platform.position[2] + dz * scale,
  ];
}

export type LockedDistrict = {
  name: string;
  position: [number, number, number];
  cost: number;
  color: string;
};

const activeBaseNames = new Set(["Sandaga", "Plateau", "Almadies", "Yoff"]);

export const LOCKED_DISTRICTS: LockedDistrict[] = locations
  .filter((l) => !activeBaseNames.has(l.name))
  .map((l, i, arr) => {
    const angle = (i / arr.length) * Math.PI * 2;
    const distance = 70;
    return {
      name: l.name,
      position: [
        Math.cos(angle) * distance,
        0,
        Math.sin(angle) * distance,
      ] as [number, number, number],
      cost: l.cost,
      color: l.tone,
    };
  });
```

- [ ] **Step 2: Verify with a throwaway script**

Create `scripts/_verify-world-data.mjs`:

```js
import { PLATFORMS, HUB_ID, getPlatform, platformByName, bridgeEntry, travelPath, clampToPlatform, LOCKED_DISTRICTS } from "../lib/world-data.ts";

console.log("platform count:", PLATFORMS.length); // expect 6
console.log("hub:", HUB_ID); // expect centre-ville
console.log("by name Sandaga Market:", platformByName("Sandaga Market")?.id); // expect sandaga
console.log("path plateau->yoff:", travelPath("plateau", "yoff").length); // expect 4
console.log("path centre-ville->yoff:", travelPath("centre-ville", "yoff").length); // expect 2
console.log("clamp far point:", clampToPlatform(1000, 1000, getPlatform("plateau")));
console.log("locked count:", LOCKED_DISTRICTS.length); // expect 15
console.log("locked excludes Sandaga:", LOCKED_DISTRICTS.some((d) => d.name === "Sandaga")); // expect false
```

Run: `npx tsx scripts/_verify-world-data.mjs` (if `tsx` is unavailable, run
`npx -y tsx scripts/_verify-world-data.mjs`, which fetches it ephemerally).

Expected output: platform count 6, hub `centre-ville`, Sandaga Market resolves
to `sandaga`, the plateau→yoff path has 4 waypoints (goes via the hub), the
centre-ville→yoff path has 2 waypoints (direct), the far clamp point returns a
point within ~7.4 of `plateau`'s center, locked count 15, and "locked excludes
Sandaga" prints `false` is wrong — it must print `true` (Sandaga is excluded).
If it prints `false`, the filter is broken — fix before continuing.

- [ ] **Step 3: Delete the verification script**

```bash
rm scripts/_verify-world-data.mjs
```

- [ ] **Step 4: Commit**

```bash
git add lib/world-data.ts
git commit -m "feat: add world-data module for 6-platform layout"
```

(If this repo has not been initialized with git yet, run `git init` and
`git add -A && git commit -m "chore: initial commit"` first, once, before this
step — check with `git status` first.)

---

### Task 2: Needs decay and warning-threshold helpers

**Files:**
- Create: `lib/needs-decay.ts`
- Test: temporary `scripts/_verify-needs-decay.mjs` (deleted after use)

**Interfaces:**
- Produces: `Needs` type, `DECAY_AMOUNT`, `NEEDS_WARNING_THRESHOLD`,
  `decayNeeds(needs)`, `needsThatCrossedWarning(before, after)`. Task 4 (game
  provider wiring) imports all four.

- [ ] **Step 1: Write `lib/needs-decay.ts`**

```ts
export type Needs = {
  hunger: number;
  energy: number;
  fun: number;
  social: number;
  hygiene: number;
};

export const DECAY_AMOUNT = 3;
export const NEEDS_WARNING_THRESHOLD = 20;

export function decayNeeds(needs: Needs): Needs {
  return {
    hunger: Math.max(0, needs.hunger - DECAY_AMOUNT),
    energy: Math.max(0, needs.energy - DECAY_AMOUNT),
    fun: Math.max(0, needs.fun - DECAY_AMOUNT),
    social: Math.max(0, needs.social - DECAY_AMOUNT),
    hygiene: Math.max(0, needs.hygiene - DECAY_AMOUNT),
  };
}

/**
 * Needs whose value was at/above the warning threshold in `before` and is
 * below it in `after` — i.e. just crossed, not "still below". Used so the
 * warning toast fires once per dip, not on every decay tick while it stays low.
 */
export function needsThatCrossedWarning(
  before: Needs,
  after: Needs,
): (keyof Needs)[] {
  return (Object.keys(after) as (keyof Needs)[]).filter(
    (key) =>
      before[key] >= NEEDS_WARNING_THRESHOLD &&
      after[key] < NEEDS_WARNING_THRESHOLD,
  );
}
```

- [ ] **Step 2: Verify with a throwaway script**

Create `scripts/_verify-needs-decay.mjs`:

```js
import { decayNeeds, needsThatCrossedWarning } from "../lib/needs-decay.ts";

const start = { hunger: 22, energy: 5, fun: 50, social: 19, hygiene: 100 };
const after1 = decayNeeds(start);
console.log("after1:", after1);
// expect hunger 19, energy 2, fun 47, social 16, hygiene 97

console.log("crossed1:", needsThatCrossedWarning(start, after1));
// expect ["hunger"] — hunger went 22 -> 19 (crossed 20); energy was already
// below 20 (5 -> 2, no new cross); social was already below 20 (19 -> 16, no
// new cross); fun/hygiene stayed well above 20.

const after2 = decayNeeds(after1);
console.log("crossed2 (already-low needs must not re-fire):", needsThatCrossedWarning(after1, after2));
// expect [] — nothing newly crosses; hunger/energy/social are already below
// 20 and stay below, fun/hygiene are still well above.
```

Run: `npx -y tsx scripts/_verify-needs-decay.mjs`

Expected: `after1` matches the comment exactly, `crossed1` is `["hunger"]`,
`crossed2` is `[]`. If `crossed1` includes `"energy"` or `"social"`, the
threshold comparison is using `<=` instead of `<`/`>=` somewhere — fix before
continuing.

- [ ] **Step 3: Delete the verification script**

```bash
rm scripts/_verify-needs-decay.mjs
```

- [ ] **Step 4: Commit**

```bash
git add lib/needs-decay.ts
git commit -m "feat: add needs decay and warning-threshold helpers"
```

---

### Task 3: Job salary lookup and explore-outcome helper

**Files:**
- Create: `lib/job-salary.ts`
- Modify: `lib/events.ts` (append explore-outcome exports — do not change
  existing exports)
- Test: temporary `scripts/_verify-job-salary.mjs` (deleted after use)

**Interfaces:**
- Consumes: `jobs` from `lib/data.ts` (existing export: array of
  `{id, name, skill, pay, time, req, open}`).
- Produces: `getJobSalary(jobName)` from `lib/job-salary.ts`; `ExploreOutcome`
  type and `randomExploreOutcome()` from `lib/events.ts`. Task 15 imports both.

- [ ] **Step 1: Write `lib/job-salary.ts`**

```ts
import { jobs } from "./data";

/**
 * Salary for a job by name. Falls back to the first (lowest-tier) job's pay
 * if the name doesn't match anything — covers an unset or stale `player.job`
 * rather than passing NaN/undefined to `earn`.
 */
export function getJobSalary(jobName: string): number {
  const job = jobs.find((j) => j.name === jobName);
  return job ? job.pay : jobs[0].pay;
}
```

- [ ] **Step 2: Append to `lib/events.ts`**

Add after the existing `wrestlers` export, at the end of the file:

```ts
export type ExploreOutcome = {
  message: string;
  funDelta: number;
  energyDelta: number;
  xpDelta: number;
};

export const exploreOutcomes: ExploreOutcome[] = [
  {
    message: "Tu croises un griot qui raconte une histoire de Dakar. Waaw !",
    funDelta: 12,
    energyDelta: -2,
    xpDelta: 10,
  },
  {
    message: "Petite marche tranquille dans le quartier. Ca fait du bien.",
    funDelta: 6,
    energyDelta: -1,
    xpDelta: 5,
  },
  {
    message: "Tu trouves un coin calme avec vue sur l'ocean.",
    funDelta: 15,
    energyDelta: -3,
    xpDelta: 10,
  },
  {
    message: senelecLines[0],
    funDelta: 0,
    energyDelta: -10,
    xpDelta: 0,
  },
  {
    message: "Un vendeur te propose un cafe Touba offert. Jerejeff !",
    funDelta: 8,
    energyDelta: 4,
    xpDelta: 5,
  },
];

export function randomExploreOutcome(): ExploreOutcome {
  return exploreOutcomes[Math.floor(Math.random() * exploreOutcomes.length)];
}
```

- [ ] **Step 3: Verify with a throwaway script**

Create `scripts/_verify-job-salary.mjs`:

```js
import { getJobSalary } from "../lib/job-salary.ts";
import { randomExploreOutcome } from "../lib/events.ts";

console.log("Vendeur ambulant:", getJobSalary("Vendeur ambulant")); // expect 4500
console.log("Entrepreneur:", getJobSalary("Entrepreneur")); // expect 28000
console.log("unknown job falls back:", getJobSalary("Astronaute")); // expect 4500 (jobs[0].pay)
console.log("explore outcome has required fields:", randomExploreOutcome());
```

Run: `npx -y tsx scripts/_verify-job-salary.mjs`

Expected: `4500`, `28000`, `4500`, and an object with `message`/`funDelta`/
`energyDelta`/`xpDelta` fields populated. If the unknown-job case prints
`undefined` or `NaN`, the fallback in `getJobSalary` is wrong — fix before
continuing.

- [ ] **Step 4: Delete the verification script**

```bash
rm scripts/_verify-job-salary.mjs
```

- [ ] **Step 5: Commit**

```bash
git add lib/job-salary.ts lib/events.ts
git commit -m "feat: add job salary lookup and explore-outcome helper"
```

---

### Task 4: Shared low-poly character model and island base

**Files:**
- Create: `components/world/simple-character.tsx`
- Create: `components/world/platform-base.tsx`

**Interfaces:**
- Produces: `SimpleAppearance` type and `SimpleCharacter` component (consumed
  by Task 5, Task 14, Task 15, and every platform task). `Island` component
  from `platform-base.tsx` (consumed by every platform task, Task 6).

- [ ] **Step 1: Write `components/world/simple-character.tsx`**

Note: this component does **not** use drei's `<ContactShadows>` — that
helper renders an extra offscreen shadow-catcher pass per instance, and this
component is instantiated ~25 times (the player + NPCs across 6 platforms).
Paying that render-pass cost 25 times over would quietly blow the perf
budget. Real shadows come for free from the scene's single `castShadow`
directional light (Task 13) plus `castShadow`/`receiveShadow` on this mesh
and the platform ground (Task 4's `Island`). `ContactShadows` is still fine
in Task 14's `character-preview.tsx`, which renders exactly one character
in its own small standalone canvas.

```tsx
"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type SimpleAppearance = {
  skinTone: string;
  outfitColor: string;
  hairStyle?: string;
  hairColor?: string;
};

type HairSpec = { shape: "box" | "sphere" | "cone"; args: [number, number, number]; y: number };

const hairGeometry: Record<string, HairSpec> = {
  afro: { shape: "sphere", args: [0.32, 12, 10], y: 1.62 },
  braids: { shape: "cone", args: [0.26, 0.5, 8], y: 1.58 },
  short: { shape: "box", args: [0.42, 0.18, 0.42], y: 1.52 },
  dreads: { shape: "cone", args: [0.28, 0.6, 10], y: 1.62 },
  bald: { shape: "sphere", args: [0.02, 4, 4], y: 1.4 },
};

export function SimpleCharacter({
  appearance,
  animation = "idle",
  phase = 0,
}: {
  appearance: SimpleAppearance;
  animation?: "idle" | "walk" | "talk";
  phase?: number;
}) {
  const body = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase;
    if (body.current) {
      if (animation === "walk") {
        body.current.position.y = Math.abs(Math.sin(t * 8)) * 0.1;
        body.current.rotation.z = Math.sin(t * 8) * 0.06;
      } else {
        body.current.position.y = 0;
        body.current.rotation.z = 0;
      }
    }
    if (torso.current) {
      const breathe = animation === "idle" ? 1 + Math.sin(t * 1.6) * 0.02 : 1;
      torso.current.scale.set(1, breathe, 1);
    }
  });

  const hair = hairGeometry[appearance.hairStyle ?? "short"] ?? hairGeometry.short;

  return (
    <group ref={body}>
      <mesh ref={torso} castShadow position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.32, 0.36, 0.9, 10]} />
        <meshStandardMaterial color={appearance.outfitColor} roughness={0.75} />
      </mesh>
      <mesh castShadow position={[0, 1.4, 0]}>
        <sphereGeometry args={[0.34, 14, 12]} />
        <meshStandardMaterial color={appearance.skinTone} roughness={0.7} />
      </mesh>
      {hair.shape === "box" && (
        <mesh position={[0, hair.y, 0]}>
          <boxGeometry args={hair.args} />
          <meshStandardMaterial color={appearance.hairColor ?? "#140c08"} />
        </mesh>
      )}
      {hair.shape === "sphere" && (
        <mesh position={[0, hair.y, 0]}>
          <sphereGeometry args={hair.args} />
          <meshStandardMaterial color={appearance.hairColor ?? "#140c08"} />
        </mesh>
      )}
      {hair.shape === "cone" && (
        <mesh position={[0, hair.y, 0]}>
          <coneGeometry args={hair.args} />
          <meshStandardMaterial color={appearance.hairColor ?? "#140c08"} />
        </mesh>
      )}
    </group>
  );
}
```

- [ ] **Step 2: Write `components/world/platform-base.tsx`**

```tsx
"use client";

export function Island({ radius, color }: { radius: number; color: string }) {
  return (
    <group>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius, 24]} />
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
        <ringGeometry args={[radius, radius + 0.6, 24]} />
        <meshStandardMaterial color="#1e4a35" roughness={1} />
      </mesh>
    </group>
  );
}
```

- [ ] **Step 3: Verify**

Run: `npm run build`

Expected: build succeeds (these two files aren't imported by any route yet,
so there's nothing to visually check — a clean build only confirms they
type-check). If the build fails, read the TypeScript error and fix the
mismatched prop/type before continuing.

- [ ] **Step 4: Commit**

```bash
git add components/world/simple-character.tsx components/world/platform-base.tsx
git commit -m "feat: add shared low-poly character model and island base"
```

---

### Task 5: NPC wander behavior

**Files:**
- Create: `components/world/npc-wanderer.tsx`

**Interfaces:**
- Consumes: `Platform` type from `@/lib/world-data`; `SimpleCharacter`,
  `SimpleAppearance` from `./simple-character`.
- Produces: `NpcWanderer` component, `props: {platform: Platform; seed: number}`.
  Consumed by every platform task (3–5 instances each).

- [ ] **Step 1: Write `components/world/npc-wanderer.tsx`**

```tsx
"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SimpleCharacter, type SimpleAppearance } from "./simple-character";
import type { Platform } from "@/lib/world-data";

const palette: SimpleAppearance[] = [
  { skinTone: "#70402b", outfitColor: "#d99f28", hairStyle: "braids", hairColor: "#150d09" },
  { skinTone: "#965b3b", outfitColor: "#1d7657", hairStyle: "short", hairColor: "#140c08" },
  { skinTone: "#4d291d", outfitColor: "#cc5d43", hairStyle: "afro", hairColor: "#100a08" },
  { skinTone: "#815035", outfitColor: "#3274a0", hairStyle: "bald" },
  { skinTone: "#9b5e3c", outfitColor: "#8d3d2f", hairStyle: "dreads", hairColor: "#1a0f08" },
];

function randomPointIn(platform: Platform): THREE.Vector3 {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.random() * Math.max(0.5, platform.radius - 1.5);
  return new THREE.Vector3(
    platform.position[0] + Math.cos(angle) * dist,
    0,
    platform.position[2] + Math.sin(angle) * dist,
  );
}

export function NpcWanderer({ platform, seed }: { platform: Platform; seed: number }) {
  const ref = useRef<THREE.Group>(null);
  const target = useRef(randomPointIn(platform));
  const start = useRef(target.current.clone());
  const [walking, setWalking] = useState(false);
  const idleUntil = useRef(0);

  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    const pos = ref.current.position;
    if (clock.elapsedTime < idleUntil.current) {
      if (walking) setWalking(false);
      return;
    }
    const dist = pos.distanceTo(target.current);
    if (dist < 0.15) {
      idleUntil.current = clock.elapsedTime + 2 + Math.random() * 3;
      target.current = randomPointIn(platform);
      if (walking) setWalking(false);
      return;
    }
    if (!walking) setWalking(true);
    pos.lerp(target.current, 1 - Math.exp(-dt * 1.4));
    const dx = target.current.x - pos.x;
    const dz = target.current.z - pos.z;
    if (Math.abs(dx) + Math.abs(dz) > 0.001) {
      ref.current.rotation.y = Math.atan2(dx, dz);
    }
  });

  return (
    <group ref={ref} position={start.current} scale={0.82}>
      <SimpleCharacter
        appearance={palette[seed % palette.length]}
        animation={walking ? "walk" : "idle"}
        phase={seed}
      />
    </group>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds (type-check only — not yet mounted anywhere).

- [ ] **Step 3: Commit**

```bash
git add components/world/npc-wanderer.tsx
git commit -m "feat: add NPC wander behavior for demo players"
```

---

### Task 6: Locked district marker

**Files:**
- Create: `components/world/locked-district-marker.tsx`

**Interfaces:**
- Consumes: `LockedDistrict` type from `@/lib/world-data`.
- Produces: `LockedDistrictMarker` component,
  `props: {district: LockedDistrict; onClick: (name: string) => void}`.
  Consumed by Task 13 (`world-6.tsx`).

- [ ] **Step 1: Write `components/world/locked-district-marker.tsx`**

```tsx
"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { LockedDistrict } from "@/lib/world-data";

export function LockedDistrictMarker({
  district,
  onClick,
}: {
  district: LockedDistrict;
  onClick: (name: string) => void;
}) {
  const marker = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (marker.current) {
      marker.current.position.y =
        1.1 + Math.sin(clock.elapsedTime * 0.6 + district.position[0]) * 0.08;
    }
  });

  return (
    <group
      position={district.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick(district.name);
      }}
    >
      <mesh receiveShadow>
        <cylinderGeometry args={[2.4, 2.8, 0.6, 10]} />
        <meshStandardMaterial color={district.color} roughness={1} transparent opacity={0.45} />
      </mesh>
      <mesh ref={marker}>
        <octahedronGeometry args={[0.4, 0]} />
        <meshStandardMaterial color="#2a241e" transparent opacity={0.7} />
      </mesh>
      <Html position={[0, 1.9, 0]} center distanceFactor={30}>
        <div className="pointer-events-none select-none whitespace-nowrap rounded-full border border-white/30 bg-black/50 px-2 py-0.5 text-[10px] font-bold text-white/80">
          🔒 Bientôt
        </div>
      </Html>
    </group>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add components/world/locked-district-marker.tsx
git commit -m "feat: add locked-district distant marker"
```

---

### Task 7: Centre Ville Park platform (the hub)

**Files:**
- Create: `components/world/platforms/centre-ville.tsx`

**Interfaces:**
- Consumes: `getPlatform("centre-ville")` from `@/lib/world-data`; `Island`
  from `../platform-base`; `NpcWanderer` from `../npc-wanderer`.
- Produces: `CentreVillePlatform` component, `props: {onClick: () => void}`.
  Consumed by Task 13.

- [ ] **Step 1: Write `components/world/platforms/centre-ville.tsx`**

```tsx
"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Instances, Instance } from "@react-three/drei";
import * as THREE from "three";
import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("centre-ville");

const treePositions: [number, number, number][] = [
  [-6, 0, -5], [6, 0, -5], [-6, 0, 5], [6, 0, 5], [-3.5, 0, 7], [3.5, 0, -7],
];
const benchPositions: [number, number, number][] = [
  [-3, 0, -2], [3, 0, -2], [-3, 0, 2], [3, 0, 2],
];
const lightPositions: [number, number, number][] = [
  [-5, 0, 0], [5, 0, 0], [0, 0, -5], [0, 0, 5],
];

export function CentreVillePlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      <Fountain />
      <Instances limit={6}>
        <coneGeometry args={[0.6, 2.1, 10]} />
        <meshStandardMaterial color="#2c7a49" roughness={0.85} />
        {treePositions.map((p, i) => (
          <Instance key={i} position={p} />
        ))}
      </Instances>
      <Instances limit={4}>
        <boxGeometry args={[1.2, 0.5, 0.5]} />
        <meshStandardMaterial color="#8a5b37" roughness={0.8} />
        {benchPositions.map((p, i) => (
          <Instance key={i} position={[p[0], 0.25, p[2]]} />
        ))}
      </Instances>
      <Instances limit={4}>
        <cylinderGeometry args={[0.07, 0.09, 1.6, 8]} />
        <meshStandardMaterial color="#e8c468" emissive="#ffdca0" emissiveIntensity={0.8} />
        {lightPositions.map((p, i) => (
          <Instance key={i} position={[p[0], 0.8, p[2]]} />
        ))}
      </Instances>
      <NpcWanderer platform={platform} seed={0} />
      <NpcWanderer platform={platform} seed={1} />
      <NpcWanderer platform={platform} seed={2} />
      <NpcWanderer platform={platform} seed={3} />
    </group>
  );
}

function Fountain() {
  const water = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (water.current) {
      water.current.position.y = 0.42 + Math.sin(clock.elapsedTime * 2) * 0.02;
    }
  });
  return (
    <group>
      <mesh castShadow position={[0, 0.2, 0]}>
        <cylinderGeometry args={[1.6, 1.8, 0.4, 20]} />
        <meshStandardMaterial color="#e8c468" roughness={0.6} />
      </mesh>
      <mesh ref={water} position={[0, 0.42, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 0.05, 20]} />
        <meshStandardMaterial color="#6fc7d8" emissive="#3fa0b8" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 1.2, 8]} />
        <meshStandardMaterial color="#d4a94a" />
      </mesh>
    </group>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds (not yet mounted — type-check only; it will be
visually checked once `world-6.tsx` mounts it in Task 13).

- [ ] **Step 3: Commit**

```bash
git add components/world/platforms/centre-ville.tsx
git commit -m "feat: add Centre Ville Park hub platform"
```

---

### Task 8: Plateau platform

**Files:**
- Create: `components/world/platforms/plateau.tsx`

**Interfaces:**
- Same pattern as Task 7: consumes `getPlatform("plateau")`, `Island`,
  `NpcWanderer`; produces `PlateauPlatform({onClick})`.

- [ ] **Step 1: Write `components/world/platforms/plateau.tsx`**

```tsx
"use client";

import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("plateau");

const buildings: { position: [number, number, number]; height: number }[] = [
  { position: [-4, 0, -2], height: 5 },
  { position: [-1, 0, 2], height: 7.5 },
  { position: [2, 0, -1], height: 4.2 },
  { position: [4.5, 0, 3], height: 6 },
  { position: [0, 0, 5], height: 3.4 },
];

export function PlateauPlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      {buildings.map((b, i) => (
        <Building key={i} position={b.position} height={b.height} tallest={i === 1} />
      ))}
      <NpcWanderer platform={platform} seed={10} />
      <NpcWanderer platform={platform} seed={11} />
      <NpcWanderer platform={platform} seed={12} />
    </group>
  );
}

function Building({
  position,
  height,
  tallest,
}: {
  position: [number, number, number];
  height: number;
  tallest: boolean;
}) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, height / 2, 0]}>
        <boxGeometry args={[2.4, height, 2.4]} />
        <meshStandardMaterial color="#8fa0b8" roughness={0.5} />
      </mesh>
      {tallest && (
        <mesh position={[0, height + 0.5, 0]}>
          <boxGeometry args={[0.08, 1, 0.6]} />
          <meshStandardMaterial color="#e8c468" />
        </mesh>
      )}
    </group>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add components/world/platforms/plateau.tsx
git commit -m "feat: add Plateau platform"
```

---

### Task 9: Sandaga Market platform

**Files:**
- Create: `components/world/platforms/sandaga.tsx`

**Interfaces:**
- Same pattern: consumes `getPlatform("sandaga")`, `Island`, `NpcWanderer`;
  produces `SandagaPlatform({onClick})`.

- [ ] **Step 1: Write `components/world/platforms/sandaga.tsx`**

Note: the stalls are **not** built with drei's `Instances`/`Instance` — each
stall's awning is a different color, and an instanced batch shares one
material, so individually-colored stalls can't share an instance batch.
At only 9 stalls this is well within the triangle budget as plain meshes.

```tsx
"use client";

import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("sandaga");

const stallPositions: [number, number, number][] = [
  [-5, 0, -5], [-2.5, 0, -5.5], [0, 0, -5], [2.5, 0, -5.5], [5, 0, -5],
  [-5, 0, 2], [-2, 0, 2.5], [1, 0, 2], [4, 0, 2.5],
];
const awningColors = ["#e6ad27", "#d14e3b", "#24785b", "#e8c064"];

export function SandagaPlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      {stallPositions.map((p, i) => (
        <Stall key={i} position={p} color={awningColors[i % awningColors.length]} />
      ))}
      <NpcWanderer platform={platform} seed={20} />
      <NpcWanderer platform={platform} seed={21} />
      <NpcWanderer platform={platform} seed={22} />
      <NpcWanderer platform={platform} seed={23} />
      <NpcWanderer platform={platform} seed={24} />
    </group>
  );
}

function Stall({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.5, 0]}>
        <boxGeometry args={[1.4, 1, 1]} />
        <meshStandardMaterial color="#77502f" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, 1.05, 0]}>
        <boxGeometry args={[1.7, 0.12, 1.3]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
    </group>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add components/world/platforms/sandaga.tsx
git commit -m "feat: add Sandaga Market platform"
```

---

### Task 10: Almadies platform

**Files:**
- Create: `components/world/platforms/almadies.tsx`

- [ ] **Step 1: Write `components/world/platforms/almadies.tsx`**

```tsx
"use client";

import { Instances, Instance } from "@react-three/drei";
import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("almadies");

const palmPositions: [number, number, number][] = [
  [-5, 0, -4], [5, 0, -4], [-5, 0, 4], [5, 0, 4],
];
const buildingPositions: [number, number, number][] = [
  [-2, 0, -1], [0, 0, 2], [2.5, 0, -2],
];

export function AlmadiesPlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      {buildingPositions.map((p, i) => (
        <ModernBuilding key={i} position={p} height={3 + i} />
      ))}
      <Instances limit={4}>
        <cylinderGeometry args={[0.14, 0.22, 4.4, 8]} />
        <meshStandardMaterial color="#73502e" roughness={1} />
        {palmPositions.map((p, i) => (
          <Instance key={i} position={[p[0], 2.2, p[2]]} />
        ))}
      </Instances>
      {palmPositions.map((p, i) => (
        <mesh key={i} position={[p[0], 4.6, p[2]]}>
          <icosahedronGeometry args={[0.7, 1]} />
          <meshStandardMaterial color="#2c7a49" />
        </mesh>
      ))}
      <NpcWanderer platform={platform} seed={30} />
      <NpcWanderer platform={platform} seed={31} />
      <NpcWanderer platform={platform} seed={32} />
    </group>
  );
}

function ModernBuilding({ position, height }: { position: [number, number, number]; height: number }) {
  return (
    <mesh castShadow position={[position[0], height / 2, position[2]]}>
      <boxGeometry args={[2, height, 2]} />
      <meshStandardMaterial color="#eaf4f1" roughness={0.3} metalness={0.1} />
    </mesh>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add components/world/platforms/almadies.tsx
git commit -m "feat: add Almadies platform"
```

---

### Task 11: Yoff platform

**Files:**
- Create: `components/world/platforms/yoff.tsx`

- [ ] **Step 1: Write `components/world/platforms/yoff.tsx`**

```tsx
"use client";

import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("yoff");

const housePositions: [number, number, number][] = [
  [-4, 0, -3], [-1.5, 0, -4], [1.5, 0, -3.5], [4, 0, -2.5], [0, 0, -1],
];
const boatPositions: [number, number, number][] = [
  [-3, 0, 3], [3, 0, 3.5],
];

export function YoffPlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      {housePositions.map((p, i) => (
        <House key={i} position={p} />
      ))}
      {boatPositions.map((p, i) => (
        <Boat key={i} position={p} />
      ))}
      <NpcWanderer platform={platform} seed={40} />
      <NpcWanderer platform={platform} seed={41} />
      <NpcWanderer platform={platform} seed={42} />
    </group>
  );
}

function House({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.6, 0]}>
        <boxGeometry args={[1.3, 1.2, 1.3]} />
        <meshStandardMaterial color="#8a5b37" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, 1.4, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.1, 0.7, 4]} />
        <meshStandardMaterial color="#2f6a8f" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Boat({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.25, 0]}>
        <boxGeometry args={[0.6, 0.4, 2]} />
        <meshStandardMaterial color="#c9833f" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.2, 6]} />
        <meshStandardMaterial color="#4a3a28" />
      </mesh>
    </group>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add components/world/platforms/yoff.tsx
git commit -m "feat: add Yoff platform"
```

---

### Task 12: Grand Théâtre platform

**Files:**
- Create: `components/world/platforms/grand-theatre.tsx`

- [ ] **Step 1: Write `components/world/platforms/grand-theatre.tsx`**

```tsx
"use client";

import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("grand-theatre");

// Stage lights stay visibly lit at all times via a high emissiveIntensity —
// no actual PointLight is added here (per the perf budget: one directional
// light for the whole scene), so this is purely a material trick.
const lightColors = ["#ff5fb0", "#ffd34d", "#5fe0ff", "#9a6bff"];

export function GrandTheatrePlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      <mesh castShadow position={[0, 3, -1]}>
        <boxGeometry args={[6, 6, 5]} />
        <meshStandardMaterial color="#5b3178" roughness={0.6} />
      </mesh>
      <mesh position={[0, 5.5, 1.55]}>
        <planeGeometry args={[5, 2.2]} />
        <meshStandardMaterial color="#e8c468" emissive="#ffe08a" emissiveIntensity={1.4} />
      </mesh>
      {lightColors.map((color, i) => (
        <mesh key={color} position={[-3 + i * 2, 0.3, 4.5]}>
          <sphereGeometry args={[0.3, 10, 8]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.2, 3]}>
        <boxGeometry args={[8, 0.3, 4]} />
        <meshStandardMaterial color="#3a2050" roughness={0.7} />
      </mesh>
      <NpcWanderer platform={platform} seed={50} />
      <NpcWanderer platform={platform} seed={51} />
      <NpcWanderer platform={platform} seed={52} />
    </group>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds.

- [ ] **Step 3: Commit**

```bash
git add components/world/platforms/grand-theatre.tsx
git commit -m "feat: add Grand Theatre platform with always-lit stage"
```

---

### Task 13: World scene composition (`world-6.tsx`)

**Files:**
- Create: `components/world/world-6.tsx`

**Interfaces:**
- Consumes: all 6 platform components, `LockedDistrictMarker`,
  `SimpleCharacter`, `PLATFORMS`, `LOCKED_DISTRICTS`, `getPlatform` from
  `@/lib/world-data`, `OnlinePlayer` type from `@/lib/multiplayer`.
- Produces: default export `World6` component with this prop signature
  (replaces `dakar-scene-3d.tsx`'s default export for `game-world-3d.tsx`):

```ts
{
  appearance: SimpleAppearance;
  playerPosition: [number, number]; // world-space [x, z]
  walking: boolean;
  onlinePlayers?: OnlinePlayer[];
  onPlatformClick: (platformName: string) => void;
  onLockedClick: (districtName: string) => void;
}
```

Task 15 (`game-world-3d.tsx`) imports this component and calls it `<Scene>`.

- [ ] **Step 1: Write `components/world/world-6.tsx`**

```tsx
"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Suspense, useRef } from "react";
import * as THREE from "three";
import { PLATFORMS, LOCKED_DISTRICTS, platformByName } from "@/lib/world-data";
import type { OnlinePlayer } from "@/lib/multiplayer";
import { SimpleCharacter, type SimpleAppearance } from "./simple-character";
import { LockedDistrictMarker } from "./locked-district-marker";
import { CentreVillePlatform } from "./platforms/centre-ville";
import { PlateauPlatform } from "./platforms/plateau";
import { SandagaPlatform } from "./platforms/sandaga";
import { AlmadiesPlatform } from "./platforms/almadies";
import { YoffPlatform } from "./platforms/yoff";
import { GrandTheatrePlatform } from "./platforms/grand-theatre";

const CAMERA_OFFSET = new THREE.Vector3(12, 15, 12);

export default function World6({
  appearance,
  playerPosition,
  walking,
  onlinePlayers = [],
  onPlatformClick,
  onLockedClick,
}: {
  appearance: SimpleAppearance;
  playerPosition: [number, number];
  walking: boolean;
  onlinePlayers?: OnlinePlayer[];
  onPlatformClick: (platformName: string) => void;
  onLockedClick: (districtName: string) => void;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.35]}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      camera={{ near: 0.1, far: 200 }}
    >
      <Suspense fallback={null}>
        <color attach="background" args={["#e6ad68"]} />
        <fog attach="fog" args={["#e8b876", 40, 95]} />
        <ambientLight intensity={0.8} color="#ffd0a0" />
        <hemisphereLight intensity={0.85} color="#ffe2b5" groundColor="#385346" />
        <directionalLight
          castShadow
          position={[20, 28, 14]}
          intensity={3}
          color="#ffd08a"
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0002}
          shadow-camera-left={-40}
          shadow-camera-right={40}
          shadow-camera-top={40}
          shadow-camera-bottom={-40}
        />
        <PerspectiveCamera makeDefault position={[12, 15, 12]} fov={38} />
        <CameraRig playerPosition={playerPosition} />

        <CentreVillePlatform onClick={() => onPlatformClick("Centre Ville Park")} />
        <PlateauPlatform onClick={() => onPlatformClick("Plateau")} />
        <SandagaPlatform onClick={() => onPlatformClick("Sandaga Market")} />
        <AlmadiesPlatform onClick={() => onPlatformClick("Almadies")} />
        <YoffPlatform onClick={() => onPlatformClick("Yoff")} />
        <GrandTheatrePlatform onClick={() => onPlatformClick("Grand Theatre")} />
        <Bridges />

        {LOCKED_DISTRICTS.map((d) => (
          <LockedDistrictMarker key={d.name} district={d} onClick={onLockedClick} />
        ))}

        <HeroPlayer appearance={appearance} position={playerPosition} walking={walking} />
        <ConnectedPlayers players={onlinePlayers} />
      </Suspense>
    </Canvas>
  );
}

function CameraRig({ playerPosition }: { playerPosition: [number, number] }) {
  const { camera } = useThree();
  const look = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const [x, z] = playerPosition;
    const desired = new THREE.Vector3(x, 0, z).add(CAMERA_OFFSET);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 2.6));
    look.current.lerp(new THREE.Vector3(x, 1, z), 1 - Math.exp(-dt * 3.2));
    camera.lookAt(look.current);
  });
  return null;
}

function Bridges() {
  const hub = PLATFORMS.find((p) => p.id === "centre-ville")!;
  return (
    <>
      {PLATFORMS.filter((p) => p.id !== "centre-ville").map((p) => {
        const dx = p.position[0] - hub.position[0];
        const dz = p.position[2] - hub.position[2];
        const length = Math.hypot(dx, dz) - hub.radius - p.radius + 1;
        const midX = (hub.position[0] + p.position[0]) / 2;
        const midZ = (hub.position[2] + p.position[2]) / 2;
        const angle = Math.atan2(dx, dz);
        return (
          <mesh key={p.id} position={[midX, 0, midZ]} rotation={[0, angle, 0]} receiveShadow>
            <boxGeometry args={[3, 0.3, length]} />
            <meshStandardMaterial color="#c9a26a" roughness={0.9} />
          </mesh>
        );
      })}
    </>
  );
}

function HeroPlayer({
  appearance,
  position,
  walking,
}: {
  appearance: SimpleAppearance;
  position: [number, number];
  walking: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const last = useRef(new THREE.Vector2(position[0], position[1]));
  useFrame((_, dt) => {
    if (!ref.current) return;
    const target = new THREE.Vector3(position[0], 0, position[1]);
    ref.current.position.lerp(target, 1 - Math.exp(-dt * 8));
    const dx = position[0] - last.current.x;
    const dz = position[1] - last.current.y;
    if (Math.abs(dx) + Math.abs(dz) > 0.001) {
      ref.current.rotation.y = Math.atan2(dx, dz);
      last.current.set(position[0], position[1]);
    }
  });
  return (
    <group ref={ref} position={[position[0], 0, position[1]]}>
      <SimpleCharacter appearance={appearance} animation={walking ? "walk" : "idle"} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[0.5, 0.6, 32]} />
        <meshBasicMaterial color="#ffdb22" toneMapped={false} />
      </mesh>
    </group>
  );
}

function ConnectedPlayers({ players }: { players: OnlinePlayer[] }) {
  return (
    <>
      {players.slice(0, 12).map((player, i) => (
        <NetworkPlayer key={player.id} player={player} fallback={i} />
      ))}
    </>
  );
}

function NetworkPlayer({ player, fallback }: { player: OnlinePlayer; fallback: number }) {
  const ref = useRef<THREE.Group>(null);
  const hub = platformByName("Centre Ville Park")!;
  const x = Number.isFinite(player.position_x) ? player.position_x : hub.position[0] + (fallback % 2 ? 2.6 : -2.6);
  const z = Number.isFinite(player.position_z) ? player.position_z : hub.position[2] + 10 - fallback * 2.7;
  useFrame((_, dt) => {
    if (ref.current) ref.current.position.lerp(new THREE.Vector3(x, 0, z), 1 - Math.exp(-dt * 5));
  });
  return (
    <group ref={ref} position={[x, 0, z]} scale={0.82}>
      <SimpleCharacter
        appearance={{
          skinTone: player.skin_tone,
          outfitColor: player.outfit_color,
          hairStyle: player.hair_style,
          hairColor: player.hair_color,
        }}
        animation="idle"
        phase={fallback * 0.8}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.52, 0.6, 24]} />
        <meshBasicMaterial color="#50e18a" toneMapped={false} />
      </mesh>
    </group>
  );
}
```

- [ ] **Step 2: Verify**

Run: `npm run build`

Expected: build succeeds. This is still not yet mounted by any route (that
happens in Task 15), so this is a type-check-only pass; the full visual check
happens at the end of Task 15.

- [ ] **Step 3: Commit**

```bash
git add components/world/world-6.tsx
git commit -m "feat: compose the 6-platform world scene with camera rig and bridges"
```

---

### Task 14: Character creation preview switch

**Files:**
- Create: `components/world/character-preview.tsx`
- Modify: `components/character-creation-v2.tsx` (swap the dynamic import
  target only — lines 15-25 and the usage at the call site)

**Interfaces:**
- Consumes: `SimpleCharacter`, `SimpleAppearance` from `./simple-character`.
- Produces: `CharacterPreview` component,
  `props: {appearance: SimpleAppearance; className?: string}` — same calling
  convention as the old `Character3D` so the call site only needs its import
  path and component name updated, not its JSX.

- [ ] **Step 1: Write `components/world/character-preview.tsx`**

```tsx
"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float } from "@react-three/drei";
import { Component, Suspense, type ReactNode, useRef } from "react";
import * as THREE from "three";
import { SimpleCharacter, type SimpleAppearance } from "./simple-character";

class Canvas3DBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="grid h-full place-items-center rounded-2xl bg-[#2a1810] text-center text-sm text-[#c9a882]">
          Aperçu 3D indisponible sur cet appareil
        </div>
      );
    }
    return this.props.children;
  }
}

function RotatingPreview({ appearance }: { appearance: SimpleAppearance }) {
  const root = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (!root.current) return;
    root.current.rotation.y += dt * 0.22;
    root.current.position.y = -1.0 + Math.sin(clock.elapsedTime * 1.4) * 0.025;
  });
  return (
    <group ref={root} position={[0, -1.0, 0]}>
      <SimpleCharacter appearance={appearance} animation="idle" />
    </group>
  );
}

export function CharacterPreview({
  appearance,
  className,
}: {
  appearance: SimpleAppearance;
  className?: string;
}) {
  return (
    <div className={className}>
      <Canvas3DBoundary>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.8, 3.6], fov: 32 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
        >
          <Suspense fallback={null}>
            <color attach="background" args={["#21130e"]} />
            <fog attach="fog" args={["#21130e", 6, 12]} />
            <ambientLight intensity={0.68} color="#ffd6aa" />
            <directionalLight
              position={[-3, 5, 4]}
              intensity={2.1}
              castShadow
              color="#ffd08a"
              shadow-mapSize={[1024, 1024]}
            />
            <pointLight position={[3, 1.5, -2]} intensity={5} distance={7} color="#2b9b86" />
            <Float speed={1.2} rotationIntensity={0.02} floatIntensity={0.05}>
              <RotatingPreview appearance={appearance} />
            </Float>
            <ContactShadows position={[0, -1.0, 0]} opacity={0.62} scale={4.2} blur={2.6} far={4} color="#080403" />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.05, 0]} receiveShadow>
              <circleGeometry args={[2.1, 48]} />
              <meshStandardMaterial color="#3a2116" roughness={0.82} />
            </mesh>
          </Suspense>
        </Canvas>
      </Canvas3DBoundary>
    </div>
  );
}
```

- [ ] **Step 2: Update `components/character-creation-v2.tsx`**

Replace lines 15-25 (the `Character3D` dynamic import) with:

```tsx
const CharacterPreview = dynamic(
  () => import("./world/character-preview").then((m) => m.CharacterPreview),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full place-items-center rounded-2xl bg-[#2a1810] text-sm text-[#c9a882]">
        Chargement de l'aperçu 3D…
      </div>
    ),
  },
);
```

Then at line 316, replace:

```tsx
<Character3D appearance={appearance} className="h-full w-full" />
```

with:

```tsx
<CharacterPreview appearance={appearance} className="h-full w-full" />
```

The `appearance` variable already built at that call site carries
`skinTone`/`outfitColor`/`hairStyle`/`hairColor` among its other fields,
which is a superset of `SimpleAppearance` — no other change needed at the
call site.

- [ ] **Step 3: Verify**

Run: `npm run build`

Expected: build succeeds. Then run `npm run dev`, open `/game` in a browser
with no saved character (clear `localStorage` if one exists from earlier
testing), and visually confirm the character-creation screen's 3D preview
shows a simple cylinder-body/sphere-head character that changes color when
you change skin tone / outfit color in the wizard, instead of the old
detailed model.

- [ ] **Step 4: Commit**

```bash
git add components/world/character-preview.tsx components/character-creation-v2.tsx
git commit -m "feat: switch character creation preview to simple low-poly model"
```

---

### Task 15: Rewrite `game-world-3d.tsx` orchestrator (HUD, travel, action panel)

**Files:**
- Modify: `components/game-world-3d.tsx` (full rewrite of the file's content
  — the file name and its export `GameWorld3D` stay the same, since
  `app/game/page.tsx` imports it by that path/name)
- Modify: `components/game-provider.tsx` (add needs-decay interval; change
  `initial.location` default)

**Interfaces:**
- Consumes: `World6` (default export) from `./world/world-6`; `PLATFORMS`,
  `LOCKED_DISTRICTS`, `getPlatform`, `platformByName`, `clampToPlatform`,
  `travelPath`, `HUB_ID`, `type Platform` from `@/lib/world-data`;
  `getJobSalary` from `@/lib/job-salary`; `randomExploreOutcome` from
  `@/lib/events`; `decayNeeds`, `needsThatCrossedWarning` from
  `@/lib/needs-decay` (used inside `game-provider.tsx`).
- Produces: `GameWorld3D` component (no props — same as before), unchanged
  external contract with `app/game/page.tsx`.

- [ ] **Step 1: Add the needs-decay interval to `components/game-provider.tsx`**

Add this import near the top of the file (after the existing `multiplayer`
import):

```ts
import { decayNeeds, needsThatCrossedWarning } from "@/lib/needs-decay";
```

Add this effect inside `GameProvider`, right after the existing
`localStorage.setItem("dakarlife-player", ...)` effect (around line 134):

```tsx
useEffect(() => {
  if (!hydrated) return;
  const needLabels: Record<string, string> = {
    hunger: "Faim",
    energy: "Énergie",
    fun: "Humeur",
    social: "Social",
    hygiene: "Hygiène",
  };
  const t = setInterval(() => {
    setPlayer((x) => {
      const before = {
        hunger: x.hunger,
        energy: x.energy,
        fun: x.fun,
        social: x.social,
        hygiene: x.hygiene,
      };
      const after = decayNeeds(before);
      const crossed = needsThatCrossedWarning(before, after);
      if (crossed.length) {
        setToast(
          `Attention : ${crossed.map((k) => needLabels[k]).join(", ")} en baisse !`,
        );
        setTimeout(() => setToast(""), 3200);
      }
      return { ...x, ...after };
    });
  }, 60000);
  return () => clearInterval(t);
}, [hydrated]);
```

This calls `setToast` directly (rather than the `notify` helper defined
later in the file) because it's inside the same component and `setToast` is
already in scope at this point — it reproduces exactly what `notify` does.

Change `initial.location` (around line 66) from:

```ts
  location: "Médina",
```

to:

```ts
  location: "Centre Ville Park",
```

This is necessary because "Médina" is one of the districts this project
turns into a locked/distant marker (see Task 1) — new players must start on
an active platform, not a locked one.

- [ ] **Step 2: Rewrite `components/game-world-3d.tsx`**

Replace the entire file with the code below. Note: the old action panel had
a 6th grid button labeled "Voix" that was dead code (clicking it ran a 5s
timer whose `finishAction` had no `"Voix"` case, so it did nothing) — actual
voice joining always happened through the separate `<VoiceRoom>` widget
rendered below the grid. This rewrite drops that dead button; voice joining
still works exactly as before via the same `<VoiceRoom>` widget.

```tsx
"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { money, useGame } from "./game-provider";
import {
  PLATFORMS,
  LOCKED_DISTRICTS,
  HUB_ID,
  getPlatform,
  platformByName,
  clampToPlatform,
  travelPath,
  type Platform,
} from "@/lib/world-data";
import { getJobSalary } from "@/lib/job-salary";
import { randomExploreOutcome } from "@/lib/events";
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

const Scene = dynamic(() => import("./world/world-6"), { ssr: false, loading: () => <WorldLoading /> });
const VoiceRoom = dynamic(() => import("./voice-room").then((m) => m.VoiceRoom), { ssr: false });

const needs = [
  ["🍖", "hunger", "Faim"],
  ["⚡", "energy", "Énergie"],
  ["😊", "fun", "Humeur"],
  ["👥", "social", "Social"],
  ["🚿", "hygiene", "Hygiène"],
] as const;

export function GameWorld3D() {
  const { player, update, spend, earn, notify, onlinePlayers, supabaseId, isDemo } = useGame();

  const startPlatform = platformByName(player.location) ?? getPlatform(HUB_ID);
  const [position, setPosition] = useState<[number, number]>([
    startPlatform.position[0],
    startPlatform.position[2],
  ]);
  const [direction, setDirection] = useState<[number, number]>([0, 0]);
  const [pathQueue, setPathQueue] = useState<[number, number, number][] | null>(null);
  const [arrivedAt, setArrivedAt] = useState<Platform | null>(startPlatform);
  const [mapOpen, setMapOpen] = useState(false);
  const [action, setAction] = useState<{ name: string; left: number; total: number } | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [profile, setProfile] = useState(false);
  const travelTarget = useRef<Platform | null>(null);

  const appearance = { skinTone: player.skinTone, outfitColor: player.outfitColor, hairStyle: player.hairStyle, hairColor: player.hairColor };
  const currentPlatform = platformByName(player.location) ?? getPlatform(HUB_ID);

  // One-time correction: if a saved player's location is no longer an
  // active platform (e.g. an old save with a now-locked district), snap
  // them to the hub rather than rendering nothing.
  useEffect(() => {
    if (!platformByName(player.location)) {
      update({ location: getPlatform(HUB_ID).name });
      notify("Bienvenue au Centre Ville Park.");
    }
  }, []);

  // Local movement within the current platform (WASD / joystick), only
  // while not mid-travel between platforms.
  useEffect(() => {
    if (pathQueue) return;
    if (!direction[0] && !direction[1]) return;
    const t = setInterval(() => {
      setPosition(([x, z]) => {
        const nx = x + direction[0] * 0.16;
        const nz = z + direction[1] * 0.16;
        return clampToPlatform(nx, nz, currentPlatform);
      });
    }, 30);
    return () => clearInterval(t);
  }, [direction, pathQueue, currentPlatform]);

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

  // Travel animation: step toward the next waypoint each tick.
  useEffect(() => {
    if (!pathQueue || pathQueue.length === 0) return;
    const [tx, , tz] = pathQueue[0];
    const t = setInterval(() => {
      setPosition(([x, z]) => {
        const dx = tx - x;
        const dz = tz - z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.3) {
          setPathQueue((q) => (q ? q.slice(1) : null));
          return [x, z];
        }
        const step = 0.18;
        return [x + (dx / dist) * step, z + (dz / dist) * step];
      });
    }, 30);
    return () => clearInterval(t);
  }, [pathQueue]);

  // When the waypoint queue empties, finalize arrival.
  useEffect(() => {
    if (pathQueue && pathQueue.length === 0) {
      setPathQueue(null);
      const dest = travelTarget.current;
      if (dest) {
        update({ location: dest.name, energy: Math.max(0, player.energy - 2) });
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
    if (name === "Travailler") {
      const salary = getJobSalary(player.job);
      earn(salary);
      update({ energy: Math.max(0, player.energy - 12), hunger: Math.max(0, player.hunger - 8), xp: player.xp + 25 });
      notify(`Shift terminé. +${money(salary)}.`);
    }
    if (name === "Manger") {
      update({ hunger: Math.min(100, player.hunger + 28) });
      notify("Café Touba et fataya. +28 faim.");
    }
    if (name === "Dormir") {
      update({ energy: Math.min(100, player.energy + 30) });
      notify("Repos terminé. +30 énergie.");
    }
    if (name === "Explorer") {
      const outcome = randomExploreOutcome();
      update({
        fun: Math.max(0, Math.min(100, player.fun + outcome.funDelta)),
        energy: Math.max(0, Math.min(100, player.energy + outcome.energyDelta)),
        xp: player.xp + outcome.xpDelta,
      });
      notify(outcome.message);
    }
  };

  const begin = (name: string, cost: number) => {
    if (cost && !spend(cost)) return;
    setAction({ name, left: name === "Travailler" ? 8 : 5, total: name === "Travailler" ? 8 : 5 });
  };

  const travelTo = (platformName: string) => {
    const dest = PLATFORMS.find((p) => p.name === platformName);
    if (!dest) return;
    if (dest.id === currentPlatform.id) {
      setMapOpen(false);
      setArrivedAt(dest);
      return;
    }
    setMapOpen(false);
    setArrivedAt(null);
    travelTarget.current = dest;
    setPathQueue(travelPath(currentPlatform.id, dest.id));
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
          onPlatformClick={travelTo}
          onLockedClick={onLockedClick}
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-44 bg-gradient-to-b from-[#1d1712]/70 to-transparent" />

      <TopHud player={player} location={currentPlatform.name} onProfile={() => setProfile(true)} />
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
      <Minimap current={currentPlatform.id} onTravel={travelTo} onLocked={onLockedClick} />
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
            current={currentPlatform.id}
            onClose={() => setMapOpen(false)}
            onTravel={travelTo}
            onLocked={onLockedClick}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {arrivedAt && !pathQueue && (
          <ActionPanel
            platform={arrivedAt}
            active={action}
            peopleHere={playersHere.length + 1}
            onClose={() => setArrivedAt(null)}
            onBegin={begin}
          />
        )}
      </AnimatePresence>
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
        <Avatar color={player.skinTone} />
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
      {PLATFORMS.map((p) => (
        <button
          key={p.id}
          onClick={() => onTravel(p.name)}
          aria-label={p.name}
          className="h-full w-full rounded-full"
          style={{
            background: p.color,
            outline: p.id === current ? "2px solid #ffd02d" : "none",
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
          {PLATFORMS.map((p) => (
            <button
              key={p.id}
              onClick={() => onTravel(p.name)}
              className={`rounded-2xl border p-3 text-left shadow-xl transition hover:-translate-y-1 ${
                p.name === current ? "border-[#ffd02d] bg-[#2b211a] text-white" : "border-white/50 bg-[#fff4dd]/95 text-[#281c14]"
              }`}
            >
              <b className="block">{p.name}</b>
              <small className="opacity-60">{p.name === current ? "Tu es ici" : "Voyager · Gratuit"}</small>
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
  platform,
  active,
  peopleHere,
  onClose,
  onBegin,
}: {
  platform: Platform;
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
        <h2 className="text-3xl font-black">{platform.name}</h2>
        <p className="text-sm text-white/60">{platform.description}</p>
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
            <VoiceRoom location={platform.name} peopleHere={peopleHere} />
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
        <Avatar color={player.skinTone} large />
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

function Avatar({ color, large = false }: { color: string; large?: boolean }) {
  return (
    <span className={`grid overflow-hidden border-2 border-[#ffd34d] ${large ? "mt-10 h-24 w-24 rounded-3xl" : "h-10 w-10 rounded-xl"}`} style={{ background: color }}>
      <span className="mx-auto mt-auto h-2/3 w-3/4 rounded-t-full bg-[#2f7653]" />
    </span>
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

Note: the `Compass` icon used for "Explorer" must exist in
`@phosphor-icons/react`'s re-export list in `components/icons.tsx` — add it
to the existing `export { ... } from "@phosphor-icons/react"` line in that
file (append `Compass` to the list) as part of this step.

- [ ] **Step 3: Verify**

Run: `npm run build`

Expected: build succeeds with no TypeScript errors referencing the old
`WORLD_DISTRICTS`/`WorldDistrict`/`dakar-scene-3d` names (they should no
longer appear anywhere in `game-world-3d.tsx`).

Then run `npm run dev`, open `/game` with a character already created (or
create one), and manually verify:
- The 6 platforms render as distinct colored islands with bridges to the
  center, plus dim locked markers on the horizon.
- WASD/arrow keys move the character within the current platform's bounds
  and stop at its edge.
- Clicking a different platform (or its minimap dot, or its entry in the
  map modal) walks the character there automatically, shows the "En route
  vers…" banner, and opens the action panel with that platform's name on
  arrival.
- Clicking a locked/dim marker shows a toast and does not move the
  character.
- The action panel's "Travailler" button shows the player's actual job's
  salary (check `app/jobs/page.tsx` to pick a non-default job, confirm the
  number shown matches that job's `pay` from `lib/data.ts`).
- The needs bars pulse red and a warning toast appears once when a need is
  manually dropped below 20% (fastest way to check: use dev tools to edit
  `localStorage["dakarlife-player"]`'s `hunger` to `15` and reload, then wait
  for the next 60s decay tick — it should NOT re-toast every subsequent tick
  while it stays low).
- The joystick on a narrow/mobile-width browser window feels directly
  responsive (no perceptible delay between touch and movement).

- [ ] **Step 4: Commit**

```bash
git add components/game-world-3d.tsx components/game-provider.tsx components/icons.tsx
git commit -m "feat: rewrite game world orchestrator for 6-platform travel, HUD, and job-based pay"
```

---

### Task 16: Delete superseded files

**Files:**
- Delete: `components/dakar-scene-3d.tsx`
- Delete: `components/stylized-character.tsx`
- Delete: `components/character-3d.tsx`
- Delete: `components/game-world-v2.tsx`
- Delete: `components/starter-room.tsx`

**Interfaces:** none — by this point nothing in the codebase should still
import any of these five files (verified in Step 2).

- [ ] **Step 1: Delete the files**

```bash
git rm components/dakar-scene-3d.tsx components/stylized-character.tsx components/character-3d.tsx components/game-world-v2.tsx components/starter-room.tsx
```

- [ ] **Step 2: Confirm nothing still imports them**

```bash
grep -rn "dakar-scene-3d\|stylized-character\|character-3d\|game-world-v2\|starter-room" --include="*.tsx" --include="*.ts" app components lib
```

Expected: no output (no matches). If anything matches, update that import
to point at the new equivalent (`world/world-6`, `world/simple-character`,
`world/character-preview`) before continuing — do not leave a dangling
import.

- [ ] **Step 3: Verify**

Run: `npm run build`

Expected: build succeeds with no "module not found" errors.

- [ ] **Step 4: Commit**

```bash
git commit -m "chore: remove superseded single-street scene and legacy character model"
```

---

### Task 17: Final full build and mobile sanity check

**Files:** none (verification only)

- [ ] **Step 1: Full clean build**

```bash
rm -rf .next
npm run build
```

Expected: build succeeds with zero errors and zero new warnings beyond what
existed before this project (compare against the pre-project baseline if any
warnings were already present).

- [ ] **Step 2: Manual end-to-end playthrough**

Run `npm run dev`, then in a browser (resize to a narrow mobile width, e.g.
390×844, and also test in Chrome's device-toolbar touch-emulation mode):

- Create a new character end-to-end (confirm the simplified 3D preview
  renders and updates with chosen colors/hair at each wizard step).
- Confirm you land on Centre Ville Park (the hub) after finishing creation.
- Walk around the hub with the joystick; confirm movement feels immediate.
- Travel to each of the 5 other platforms at least once (via tap-to-travel
  in the 3D view, the minimap, and the full map modal — try all three entry
  points at least once each) and confirm each one's distinct geometry/props
  render (Plateau's towers, Sandaga's stalls, Almadies' palms, Yoff's
  boats/houses, Grand Théâtre's always-lit stage lights).
- From any platform's action panel, do one "Travailler" and confirm the
  VCFA earned matches that job's salary from `/jobs`, one "Manger", one
  "Dormir", and one "Explorer" (confirm a toast with a flavor message
  appears and fun/energy/xp change).
- Open the Chat and Boutique buttons from the action panel and confirm both
  navigate correctly and are no longer unreachable.
- Confirm a locked marker (either in the 3D world or the map modal) shows a
  "Bientôt disponible" toast and does not move the character.
- Leave the tab open for 60+ seconds and confirm a need bar visibly
  decreases without taking any action.

- [ ] **Step 3: Commit (only if Steps 1–2 surfaced fixes)**

If the manual check required any code fixes, commit them now with a
specific message describing what was wrong; if no fixes were needed, there
is nothing to commit for this task.
