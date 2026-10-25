# Furnished home interiors

Every rental and house entrance uses a single 10 × 10 metre floor with a furnished bedroom, bathroom and living room. A fourth section is reserved for the future kitchen and contains no appliances or cabinets. Three 1.6m internal doorways connect the rooms; a separate front opening leads back to the street. Housing themes retain their own wall finishes.

Enter a house in the city, or open `/dev/home` for a direct preview. The default camera shows the complete roofless home. Near walls and interior partitions are cut away; far exterior walls retain windows and room context. Drag to turn or tilt, wheel/pinch to zoom, **Whole home** to switch to following the character, and **Reset view** to frame the complete floor. **Walls cut away** raises the walls for inspection.

Use WASD, arrows, touch controls, or click an empty floor tile to walk. Walls, doorway openings and furniture share the same navigation plan. Swept movement prevents crossing thin partitions. Bed, bathing and living room actions retain the existing needs and animation systems. Cooking actions are unavailable while the kitchen is reserved.

The base room furnishings are available in every home. The furniture editor still manages purchased decor. When an old layout conflicts with the new partitions, its preview moves pieces to safe positions or leaves them in inventory reserve. The original saved layout changes only when **Enregistrer** is chosen. New placements must preserve doorways, action points, the exit and the empty kitchen.

The floor plan is `lib/home-3d-plan.ts`; furnishing validation is `lib/home-3d-furnishing.ts`; architecture and catalog furniture are in `lib/home-room-art.ts`. Tests cover every housing tier, doorway routes, continuous wall collision, furniture clearance, saved-layout migration, geometry, action picking, and the empty kitchen. Browser checks cover walking across all rooms, floor clicking, keyboard collision, camera controls, nap/stand and bathing, plus desktop and mobile framing.
