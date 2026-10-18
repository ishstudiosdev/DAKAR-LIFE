import * as THREE from "three";

/** Merge static, solid-color boxes into two instanced draw calls (shadowed/unshadowed). */
export function batchStaticCityBoxes(scene: THREE.Scene): { boxes: number; batches: number } {
  const boxes: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>[] = [];
  scene.updateMatrixWorld(true);
  scene.traverse((object) => {
    if (object instanceof THREE.InstancedMesh || !(object instanceof THREE.Mesh)) return;
    if (object.userData.cityStaticBox !== true) return;
    if (!(object.geometry instanceof THREE.BoxGeometry) || !(object.material instanceof THREE.MeshStandardMaterial)) return;
    if (!object.visible || object.material.map || object.material.transparent || object.material.opacity !== 1) return;
    boxes.push(object as THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>);
  });
  let batches = 0;
  for (const castShadow of [false, true]) {
    const source = boxes.filter((mesh) => mesh.castShadow === castShadow);
    if (!source.length) continue;
    const batch = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.87 }),
      source.length,
    );
    batch.name = castShadow ? "city-static-shadow-boxes" : "city-static-flat-boxes";
    batch.castShadow = castShadow;
    batch.receiveShadow = true;
    const dimensions = new THREE.Matrix4();
    source.forEach((mesh, index) => {
      const { width, height, depth } = mesh.geometry.parameters;
      dimensions.makeScale(width, height, depth);
      batch.setMatrixAt(index, mesh.matrixWorld.clone().multiply(dimensions));
      batch.setColorAt(index, mesh.material.color);
      mesh.parent?.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    });
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    batch.computeBoundingSphere();
    scene.add(batch);
    batches++;
  }
  return { boxes: boxes.length, batches };
}
