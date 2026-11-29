import { type EditorDocument, type EditorObject, type EditorPrefab, parseEditorDocument } from './dakar-editor-data';

/** Store a group around its centre, retaining materials and imported asset references. */
export function captureEditorPrefab(id: string, name: string, objects: EditorObject[]): EditorPrefab {
  if (!objects.length) throw new Error('Choose at least one object for the prefab.');
  const x = objects.reduce((sum, o) => sum + o.position[0], 0) / objects.length;
  const z = objects.reduce((sum, o) => sum + o.position[2], 0) / objects.length;
  const y = Math.min(...objects.map(o => o.position[1]));
  return { id, name, objects: objects.map(o => ({ ...structuredClone(o), districtId: undefined,
    position: [o.position[0] - x, o.position[1] - y, o.position[2] - z] })) };
}

export function placeEditorPrefab(document: EditorDocument, prefab: EditorPrefab,
  origin: {x: number; y: number; z: number}, angle: number, prefix: string, districtId?: string): EditorDocument {
  const c = Math.cos(angle), s = Math.sin(angle);
  const objects = prefab.objects.map((o, index): EditorObject => ({ ...structuredClone(o),
    id: `${prefix}-${index}`, districtId,
    position: [origin.x + c * o.position[0] + s * o.position[2], origin.y + o.position[1], origin.z - s * o.position[0] + c * o.position[2]],
    rotation: [o.rotation[0], o.rotation[1] + angle, o.rotation[2]] }));
  return parseEditorDocument({ ...document, objects: [...document.objects, ...objects] });
}
