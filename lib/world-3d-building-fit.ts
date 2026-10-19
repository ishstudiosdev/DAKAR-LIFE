import * as THREE from "three";

/** Keep all façade details within the map's authored plot, not just the walls. */
export function fitBuildingToLot(group: THREE.Group, lotWidth: number, lotDepth: number, margin = 0.04): void {
  if (lotWidth <= 0 || lotDepth <= 0) return;
  group.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3().setFromObject(group);
  if (bounds.isEmpty()) return;
  const width = bounds.max.x - bounds.min.x;
  const depth = bounds.max.z - bounds.min.z;
  const usableWidth = Math.max(0.01, lotWidth - margin * 2);
  const usableDepth = Math.max(0.01, lotDepth - margin * 2);
  group.scale.x *= Math.min(1, usableWidth / Math.max(width, 0.01));
  group.scale.z *= Math.min(1, usableDepth / Math.max(depth, 0.01));
  group.updateWorldMatrix(true, true);
  bounds.setFromObject(group);
  group.position.x += group.position.x - (bounds.min.x + bounds.max.x) / 2;
  group.position.z += group.position.z - (bounds.min.z + bounds.max.z) / 2;
}
