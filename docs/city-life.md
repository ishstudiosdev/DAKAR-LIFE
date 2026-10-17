# Selecting destinations and bringing the city to life

Click or tap a building, its name or its picture to travel to its entrance and
enter automatically. The home enters too. Owned cars unlock a visible Marche /
Voiture toggle beside travel controls. Drive mode plans an actual road trip,
including walking to the pickup and from the dropoff to the door. Unavailable
cars, insufficient fuel and very short trips fall back to walking. Detailed
taxi, car rapide and private-car choices remain in the travel menu.

Hovering enlarges the name and purpose icon together, keeping text readable as
the camera zooms out. It does not regenerate building geometry. Labels use
small cached textures; reduced-motion preferences make the hover change instant.
Dragging and touch gestures retain their existing camera behavior.

Occluded players, residents, shopkeepers and online peers get a translucent mint
silhouette above scenery. It follows the actor's position, scale, gait and pose,
and appears only when a foreground solid covers the head or torso. Projected
outlines exclude empty bounding-box corners and open training rings. Buildings retain
their opacity. Interior furniture can still fade. Silhouettes use a few ordinary
vector shapes with no additional shader or full-screen effect.

Each of the 40 missions has a pose/sound profile. The shared rig animates food
and utensils, cooking and steam, typing, parcel handling, tools, painting,
gardening, books, photography, performance, dance, balance boards, fish baskets
and training weights. Existing sleeping, washing, seated eating, sofa recovery,
salon service and phone recovery have matching poses. Dining and salon service
place the actor at their seat. A successful payment plays a till bell; income
retains its reward chime. Procedural action audio follows the activity lifetime,
stops scheduling when muted or hidden, and removes its timer/listeners on cleanup.
No audio or animation files are downloaded.

Twelve ambient cars circulate through six neighborhood road circuits, using
three purchasable model colors/proportions. Their closed routes use the same
road graph as player vehicles. They leave space ahead of other traffic, freeze
indoors and redraw only visible cars at 20 Hz. Vehicle bodies stay on asphalt,
including turns. Walks to all vehicle pickups use intersection crossings.

Three beach sections occupy different sides of the stylized game map:

- West: Plage de Ngor, surf instruction and board balance.
- North: Plage de Yoff, fish baskets and welcoming the pirogues.
- East: Plage des champions, sand training inspired by local wrestling culture.

Sand is restricted to these three outer shoreline sections. No beach tiles
extend into the city interior or across roads. Ngor's parasols stay on the west
coast; the inland Almadies promenade uses pale paving instead of beach sand.

These are game-map placements, not a geographic map of Dakar. Surfing and coastal
fishing references include the [Senegal tourism board's brochure](https://www.visitezlesenegal.com/wp-content/uploads/2025/11/ASPT_DEPLIANT_A2_OUVERT_A6_FERME_HD-31-FRANCAIS.pdf)
and the [Senegal fisheries authority's coastal fishing program](https://surveillance-peches.gouv.sn/campagne-de-sensibilisation-sur-les-dangers-lies-aux-activites-des-pecheurs-artisans-a-yoff-ngor-ouakam-soumbedioune-et-hann/).
Each beach has its own equipment, host and timed money/XP/status mission. They
remain outdoor activities; the 37 business interiors and their commerce remain.

Validation uses the full existing suite, action anatomy/silhouette checks, audio
lifecycle checks, 7,200 traffic steps with full vehicle footprint checks, all
beach approaches and reward settlement, and desktop/mobile browser interaction.
`scripts/check-city-life.js` exercises hover, direct walking/driving, entry,
seated food purchases with sound, beach actions/rewards, mute and camera rotation.
`scripts/check-city-life-mobile.js` uses actual touch input at phone DPR 3 and
checks sound/camera controls during activity plus automatic return-home entry.
`scripts/check-browser-budget.js` checks resolution, frame caps and hidden-tab
pause/resume. Browser measurements describe the test browser, not a hardware
benchmark. Official PixiJS skills were installed locally; no game dependency was
added.
