import * as THREE from "three";
import { AVATAR_EMOTES, avatarAnimationUrl, type AvatarAnimationId } from "./world-3d-animation-catalog";
import type { ActionSound } from "./action-presentation";

const TRANSITION_SECONDS = 0.2;
const RUN_AFTER_SECONDS = 5;
const clipPromises = new Map<AvatarAnimationId, Promise<THREE.AnimationClip>>();

/** The original player FBX and the Mixamo clips share the same hip axes. */
function retargetClip(clip: THREE.AnimationClip): THREE.AnimationClip {
  // Game navigation and furniture interactions own root position. The FBX
  // hip translation is in centimeters and would displace the model off-screen.
  clip.tracks = clip.tracks.filter((track) => track.name !== "mixamorigHips.position");
  return clip;
}

function loadClip(id: AvatarAnimationId): Promise<THREE.AnimationClip> {
  let pending = clipPromises.get(id);
  if (!pending) {
    pending = fetch(avatarAnimationUrl(id)).then((response) => {
      if (!response.ok) throw new Error(`${id}: HTTP ${response.status}`);
      return response.json();
    }).then((json) => retargetClip(THREE.AnimationClip.parse(json))).catch((error) => {
      clipPromises.delete(id);
      throw error;
    });
    clipPromises.set(id, pending);
  }
  return pending;
}

export function nextMoveTime(previous: number, moving: boolean, deltaSeconds: number): number {
  return moving ? previous + Math.max(0, deltaSeconds) : 0;
}

export function avatarLocomotion(moveTime: number, moving: boolean, walkingOnly = false): "idle" | "walk" | "run" {
  return !moving ? "idle" : !walkingOnly && moveTime >= RUN_AFTER_SECONDS ? "run" : "walk";
}

type Override = { id: AvatarAnimationId; hold: boolean; endsAt?: number };

/** Three.js equivalent of an Animator Controller; one instance per FBX character. */
export class World3DAvatarAnimator {
  readonly mixer: THREE.AnimationMixer;
  readonly gender: string;
  moveTime = 0;
  speed = 0;
  idleTime = 0;
  private lastTime: number | null = null;
  private nextYawn = 30 + Math.random() * 15;
  private override: Override | null = null;
  private desired: AvatarAnimationId = "idle";
  private loading: AvatarAnimationId | null = null;
  private playing: AvatarAnimationId | null = null;
  private currentAction: THREE.AnimationAction | null = null;
  private actions = new Map<AvatarAnimationId, THREE.AnimationAction>();
  private stops: Array<{ action: THREE.AnimationAction; at: number }> = [];

  constructor(private model: THREE.Group, gender?: string, private clipLoader: (id:AvatarAnimationId)=>Promise<THREE.AnimationClip> = loadClip, private randomizeIdleStart=false) {
    this.mixer = new THREE.AnimationMixer(model);
    this.gender = gender?.toLowerCase() ?? "";
    void Promise.all([this.clipLoader("idle"), this.clipLoader("walk"), this.clipLoader("run")]).catch((error) =>
      console.error("Dakar Life locomotion animation failed to load", error));
  }

  get locked(): boolean { return this.override !== null; }
  get running(): boolean { return this.moveTime >= RUN_AFTER_SECONDS && !this.locked; }
  get state(): string { return this.playing ?? "loading"; }
  get parameters() {
    return {
      Speed: this.speed, MoveTime: this.moveTime,
      IsSitting: this.override?.id === "sit" || this.override?.id === "sitFemale" || this.override?.id === "sitMale",
      IsSleeping: this.override?.id === "sleep",
      IsEmoting: !!this.override && !this.override.hold,
      EmoteIndex: this.override ? AVATAR_EMOTES.indexOf(this.override.id) + 1 : 0,
    };
  }

  /** One-shot animations lock movement, then return to idle when playback ends. */
  trigger(id: AvatarAnimationId): boolean {
    if ((id === "femaleDance" || id === "thankfulFemale" || id === "sitFemale" || id === "phoneFemale") && this.gender !== "femme") return false;
    if (id === "sitMale" && this.gender === "femme") return false;
    if (this.override?.hold) return false;
    this.override = { id, hold: false };
    if (this.playing === id) this.playing = null;
    this.moveTime = 0;
    return true;
  }

  /** Sitting and sleeping remain active until an explicit stand-up request. */
  hold(id: "sit" | "sleep"): void {
    this.override = { id, hold: true };
    if (this.playing === id) this.playing = null;
    this.moveTime = 0;
  }

  standUp(): void {
    if (this.override?.hold) {
      this.override = { id: "standUp", hold: false };
      if (this.playing === "standUp") this.playing = null;
    }
  }

  update(moving: boolean, sound: ActionSound | null, time: number, walkingOnly = false): boolean {
    const elapsed = this.lastTime === null ? 0 : Math.max(0, time - this.lastTime);
    const dt = Math.min(elapsed, 0.1);
    this.lastTime = time;
    for (const stop of this.stops) if (time >= stop.at && stop.action !== this.currentAction) stop.action.stop();
    this.stops = this.stops.filter((stop) => time < stop.at);

    if (this.override?.endsAt !== undefined && time >= this.override.endsAt) {
      if (this.override.hold && this.override.id === "sit") {
        // Sit down once, then keep the gender-specific seated pose until explicit stand-up input.
        this.override = { id: this.gender === "femme" ? "sitFemale" : "sitMale", hold: true };
      } else if (!this.override.hold) this.override = null;
    }
    // Releasing movement always resets MoveTime, so the next input begins at walking speed.
    this.moveTime = nextMoveTime(this.moveTime, moving && !this.locked && !sound, elapsed);
    this.speed = !moving || this.locked ? 0 : !walkingOnly && this.moveTime >= RUN_AFTER_SECONDS ? 2 : 1;
    this.idleTime = moving || this.locked || sound ? 0 : this.idleTime + dt;
    if (!this.override && this.idleTime >= this.nextYawn) {
      this.override = { id: "yawn", hold: false };
      this.idleTime = 0;
      this.nextYawn = 30 + Math.random() * 15;
    }

    // Only a drink interaction uses the drinking clip; running shower water never does.
    // Bed and sofa postures come from explicit furniture interactions, not audio cues.
    const soundClip: AvatarAnimationId | null = sound === "phone" ?
      (this.gender === "femme" ? "phoneFemale" : "phoneMale") : sound === "drink" ? "drink" :
      sound === "keyboard" ? "tablet" : sound === "music" ? "dance" : null;
    const id = this.override?.id ?? soundClip ?? avatarLocomotion(this.moveTime, moving && !sound, walkingOnly);
    this.request(id, time);
    this.mixer.update(dt);
    return this.currentAction !== null;
  }

  private request(id: AvatarAnimationId, time: number): void {
    if (id !== this.desired) this.desired = id;
    if (this.playing === id || this.loading === id) return;
    this.loading = id;
    void this.clipLoader(id).then((clip) => {
      if (this.loading === id) this.loading = null;
      if (this.desired !== id) return;
      let next = this.actions.get(id);
      if (!next) {
        next = this.mixer.clipAction(clip);
        this.actions.set(id, next);
      }
      const loop = ["idle", "walk", "run", "sit", "sitFemale", "sitMale", "sleep", "sitTalk", "phoneFemale", "phoneMale", "phonePace", "talk", "tablet", "boxing", "dance", "drink"].includes(id);
      next.reset().setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      if(id==='idle'&&this.randomizeIdleStart)next.time=Math.random()*clip.duration;
      next.clampWhenFinished = !loop;
      next.play();
      if (this.currentAction && this.currentAction !== next) {
        next.crossFadeFrom(this.currentAction, TRANSITION_SECONDS, false);
        this.stops.push({ action: this.currentAction, at: (this.lastTime ?? time) + TRANSITION_SECONDS });
      }
      this.currentAction = next;
      this.playing = id;
      if (this.override?.id === id && (!this.override.hold || id === "sit"))
        this.override.endsAt = (this.lastTime ?? time) + clip.duration;
    }).catch((error) => {
      if (this.loading === id) this.loading = null;
      if (this.override?.id === id) this.override = null;
      console.error(`Dakar Life animation ${id} failed to load`, error);
    });
  }
}
