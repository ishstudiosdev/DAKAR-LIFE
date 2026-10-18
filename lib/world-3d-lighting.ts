import * as THREE from "three";
import { dayPhase, lighting, PHASE_LABEL } from "./daytime";

/** Translate the shared game clock into a restrained outdoor 3D palette. */
export function world3DLighting(hour: number) {
  const light = lighting(hour);
  const background = new THREE.Color("#becdc7").lerp(new THREE.Color(light.tint), Math.min(0.88, light.tintAlpha * 1.9));
  const sunColor = new THREE.Color("#ffe2b9").lerp(new THREE.Color(light.tint), Math.min(0.8, light.tintAlpha * 1.4));
  const hemisphereColor = new THREE.Color("#ffefd5").lerp(new THREE.Color("#9aabd4"), light.lights * 0.8);
  return {
    background,
    sunColor,
    hemisphereColor,
    sunIntensity: 3.1 - light.lights * 2.85,
    hemisphereIntensity: 2.35 - light.lights * 1.45,
    lampIntensity: 0.15 + light.lights * 2.6,
  };
}

export function world3DClockLabel(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  return `${PHASE_LABEL[dayPhase(h)]} ${String(Math.floor(h)).padStart(2, "0")}:${String(Math.floor((h % 1) * 60)).padStart(2, "0")}`;
}
