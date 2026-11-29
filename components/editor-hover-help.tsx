"use client";

import { useId, useRef, useState, type ReactNode } from 'react';
import styles from './dakar-map-editor.module.css';

const explanations: Record<string, string> = {
  'Load project': 'Load the scene saved in the project. Your browser draft is replaced; Undo restores it.',
  'Save to project': 'Write this scene to the local project so it appears in the game.',
  'Import JSON': 'Open an exported map file. Review the scene before saving to the project.',
  'Export JSON': 'Download a backup of your current map, including unsaved edits.',
  'Map options': 'Extend the city with blank land or an editable copy of this map.',
  'Import assets': 'Import your own 3D models and their texture files.',
  'Codex': 'Describe a map change and review the proposed edits before applying them.',
  'Move': 'Move the selected object using the colored handles. Shortcut: W.',
  'Rotate': 'Turn the selected object using the rotation rings. Shortcut: E.',
  'Resize': 'Scale the selected object along one or all axes. Shortcut: R.',
  'Focus': 'Center the camera on your selection, or frame the whole map. Shortcut: F.',
  'Draw road': 'Click to place road points, then press Enter to finish. Escape cancels.',
  'Draw land': 'Click the corners of a new land boundary, then press Enter to close it.',
  'Draw lot': 'Outline a building plot. Press Enter to finish; drag its corners to reshape it.',
  'Snap': 'Align movement to half metres, rotation to 15 degrees, and scale to tenths.',
  'Curved road': 'Round the corners of newly drawn roads.',
  'Top view': 'Look straight down to align streets, lots and buildings.',
  'Angled view': 'Return to an angled overview of the current camera target.',
  'Reset scene': 'Restore the original layout after confirmation. You can undo the reset.',
  'Visible in game': 'Show or hide this object in both the editor and the game.',
  'Duplicate': 'Create an editable copy beside the selected object or road. Shortcut: Ctrl D.',
  'Delete': 'Remove the selection. Use Undo to restore it.',
  'Preview game': 'Open the game in another tab to check your saved map.',
  'Furniture studio': 'Open the furniture editor.',
  'Original Dakar': 'Open the Original Dakar map editor.',
  'Dakar 2': 'Open the checkpoint from before the suburb and downtown redesign.',
  'Partner Dakar': 'Open your partner’s latest imported map with its own draft and project save.',
  'Districts': 'Organize objects, roads and land by neighborhood, and filter the workspace.',
  'Land & building lots': 'Select and reshape land boundaries and building plots.',
  'Roundabouts & placement': 'Set placement coordinates and create a circular road.',
  'Building groups & prefabs': 'Capture selected objects as a reusable group and place copies.',
  'Landmarks': 'Mark important objects and find them quickly.',
  'Create district': 'Create a neighborhood and filter the workspace to its contents.',
  'Remove district': 'Remove the neighborhood label while keeping its objects, roads and land.',
  'Rename': 'Apply the entered name to this district.',
  'Capture group': 'Save the checked objects as a reusable prefab with their relative positions.',
  'Place prefab': 'Place a copy of the saved group at the placement coordinates.',
  'Remove saved prefab': 'Remove the reusable template. Existing placed copies stay on the map.',
  'Add roundabout': 'Create a circular road using the placement center, radius and road width.',
  'Add boundary vertex': 'Insert a point midway along the closing edge of this boundary.',
  'Use as placement centre': 'Use the average of the selected boundary corners as the placement center.',
  'Delete shape': 'Remove this land boundary or building lot. Undo restores it.',
  'Edit rectangular boundary as polygon': 'Convert the rectangle into four editable corners.',
  '+ Add to map': 'Place the chosen asset on the map and select it for editing.',
  '+ Add blank area': 'Extend the map in the chosen direction with empty land.',
  'Duplicate whole map': 'Extend the map with an editable copy of all its contents.',
  'Choose PNG': 'Choose a PNG image to apply to the selected object’s surfaces.',
  'Upload surface PNG': 'Choose a PNG texture for this neighborhood’s selected ground surface.',
  'Reset this surface': 'Restore the selected neighborhood surface to its default finish.',
  'Remove texture': 'Remove this object’s custom texture and restore its original materials.',
};

function explanation(control: HTMLElement) {
  const test = control.dataset.testid ?? '';
  if (test.startsWith('object-')) return 'Select this object to edit its properties. Double-click to center the camera on it.';
  if (test.startsWith('road-') && control.tagName === 'BUTTON') return 'Select this road to edit its width and points. Double-click to center the camera on it.';
  if (control.title) return control.title;
  const label = (control.getAttribute('aria-label') || control.textContent || control.closest('label')?.textContent || '').replace(/\s+/g, ' ').trim();
  for (const [name, help] of Object.entries(explanations)) if (label === name || label.startsWith(name + ' ')) return help;
  if (control.id === 'object-search') return 'Filter objects and roads by name or ID.';
  if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
    const field = control.getAttribute('aria-label') || control.labels?.[0]?.childNodes[0]?.textContent?.trim() || control.closest('fieldset')?.querySelector('legend')?.textContent || 'value';
    return `${control instanceof HTMLSelectElement ? 'Choose' : control.type === 'checkbox' ? 'Toggle' : 'Change'} ${field}${control.type === 'number' ? '. Enter a number or use the arrow keys.' : '.'}`;
  }
  return label ? `${label.replace(/[↗…]/g, '').trim()}.` : '';
}

/** One delegated tooltip: hovering never rerenders the editor or its 3D scene. */
export default function EditorHoverHelp({ children }: { children: ReactNode }) {
  const id = useId();
  const target = useRef<HTMLElement | null>(null);
  const [help, setHelp] = useState<{ text: string; left: number; top: number } | null>(null);
  const clear = () => {
    if (target.current) {
      const ids = target.current.getAttribute('aria-describedby')?.split(' ').filter(value => value !== id).join(' ');
      if (ids) target.current.setAttribute('aria-describedby', ids); else target.current.removeAttribute('aria-describedby');
    }
    target.current = null; setHelp(null);
  };
  const show = (element: EventTarget | null) => {
    const control = element instanceof Element ? element.closest<HTMLElement>('button,a,input:not([hidden]),select,summary') : null;
    if (control === target.current) return;
    clear();
    if (!control) return;
    const text = explanation(control); if (!text) return;
    const rect = control.getBoundingClientRect();
    target.current = control; control.setAttribute('aria-describedby', [control.getAttribute('aria-describedby'), id].filter(Boolean).join(' '));
    setHelp({ text, left: Math.max(8, Math.min(rect.left, window.innerWidth - 296)), top: Math.max(8, Math.min(rect.bottom + 8, window.innerHeight - 100)) });
  };
  return <div className={styles.helpScope} onPointerOver={event => show(event.target)} onPointerLeave={clear} onFocusCapture={event => show(event.target)} onBlurCapture={clear} onPointerDownCapture={clear} onKeyDownCapture={event => { if (event.key === 'Escape') clear(); }} onScrollCapture={clear}>
    {children}
    {help && <div id={id} role="tooltip" className={styles.hoverHelp} style={{ left: help.left, top: help.top }}>{help.text}</div>}
  </div>;
}
