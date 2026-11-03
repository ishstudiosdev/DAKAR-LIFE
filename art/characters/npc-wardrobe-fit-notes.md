# NPC wardrobe fitting study

An arm-weight isolation trial removed opposite-side bone influences from the shirt study. The raised-arm close-up still showed the same opening, so the trial was reverted; this does not fix the armhole topology.

The second hijab study replaces the stair-stepped face cutout with a smooth continuous boundary. Front and side renders are `hijab-v2-front.png` and `hijab-v2-side.png` in local data. The silhouette remains stiff and the shoulder intersects the cloth in the side render, so it remains excluded from NPC assets. The study was exported separately as `fatou-hijab-v2-study.glb` and did not replace the city asset.

A third isolated study widens the shoulder portion. The static side render no longer shows the large shoulder patch breaking through, but the front and side still have a stiff cone silhouette and the forehead opening is too large. `hijab-v3-front.png` and `hijab-v3-side.png` show the result. It has not been checked with head turns or walking and is not integrated.

The fourth study lowers the opening at the forehead and gives the hem a curved fall. The static front render (`hijab-v4-front.png`) still looks like a rigid cape rather than draped cloth. This procedural silhouette is not an acceptable finished hijab; it remains isolated and needs a different modeling approach and animation review.

The fifth study narrows the cloth front and back while retaining a wider shoulder flare. The side render (`hijab-v5-side.png`) shows the shoulder poking through again. This trial is not integrated and confirms that the current simple radial surface cannot satisfy both drape and shoulder clearance by adjusting width alone.

The sixth trial increases cloth depth around the shoulders. The visible shoulder intersection is smaller in `hijab-v6-side.png`, but it persists, and no motion fit is established. This remains a local study; a fitted shoulder surface and weights are needed before use.

The seventh trial projects the lower cloth against the base body's shoulder geometry. The side render (`hijab-v7-side.png`) still shows the dressed shoulder intersecting it: fitting against the underlying body alone misses the separate top and its deformation. The result remains excluded from the city and needs fitting against the dressed, posed character.

The eighth trial includes the fitted top in the projection. The static side view (`hijab-v8-side.png`) reduces the shoulder breakthrough, though a small irregularity remains at the hem and the drape remains stiff. This is a neutral-pose study; it is not a motion or full-body-shape validation and remains excluded from city assets.

Four sampled poses of the actual Fatou walking clip are rendered from front, side and back as `hijab-v8-walk-*.png`. The covering stays on the head in these samples, but looks stiff and has an uneven shoulder edge. The clay review does not establish textured fit, full-cycle clearance or head-turn behavior. It remains a study.

The older NPC service apron was tested against the approved Vertex female body in an isolated Blender scene. Its bib intersects the top and has a broken edge, and the waist tie is displaced. The panel was made for a different body and cannot be used as a drop-in garment.

The replacement experiment builds the bib from the fitted Vertex top and a new lower apron panel. Reproduce the static study with `blender -b --factory-startup --python-exit-code 1 -P scripts/blender-review-npc-wardrobe-fit.py`. Front, side and back images are written to `.local-data/vertex-pack/npc-apron-fitted-*.png`; the script does not export or modify a game asset. This is only a fit study, not a rig or animation test.

The bib's surface is smoother after welding the clipped triangles. The first side view exposed a floating lower panel; the revised side render showed it closer to the legs, though the panel remained stiff. Experimental straps are now visible, but still need fitting.

The first rigged render deformed severely because Blender initialized all newly created shape keys at 1. Copying each source key's value restored the neutral render. A subsequent render at 0.5 Large Torso and 0.5 Large Hips distorts the garment. Blending eight nearby morph deltas reduces sharp ripples, but the bib still bulges and separates from the lower panel. The body's Large Torso key itself has a measured maximum displacement of 0.1271 Blender units; the clothing needs a tailored shape rather than blindly copying nearby displacements. Weight totals alone do not verify a correct garment. The script keeps the study isolated and does not export to the game. Validate morphs and inspect front, side and back during idle and movement before adding it to Original Dakar. Keep the earlier experimental hijab out of the city until it is fitted and visually reviewed as well.

A control render with the apron hidden (`npc-apron-reference-body-variation.png`) shows that the existing Marième shirt also becomes faceted and separates around the chest at the same morph values. Correcting only the apron will therefore not resolve the larger-body look; the fitted shirt and its morph normals/shape must be examined as well.

A diagnostic render (`npc-shirt-welded-body-variation.png`) clears the shirt's custom split normals and welds coincident vertices before skinning. This makes the larger-body surface noticeably smoother, but the chest still has an unnatural crease and needs geometry/shape work. The diagnostic modifier is transient; it has not been applied to the game asset, and must be tested through export and animation before production use.

The matching body-only render (`npc-body-without-shirt-variation.png`) shows the underlying character includes a sculpted bra. The existing shirt was constructed by offsetting the body surface, so its chest follows that bra's seam and contour; recalculating normals cannot remove the shape. A proper outer garment needs independently modeled chest geometry and rigging rather than simply offsetting the underwear surface. Its overlap with the undergarment must be tested across the body morphs.

An initial independent outer-torso blockout is rendered as `npc-independent-shirt-blockout.png`. Its chest no longer follows the bra contour, but the lower edge clips through the undergarment, and it has no sleeves or rig. This blockout is not suitable for the city; it demonstrates that the outer shell must be tailored to the actual morphed body rather than approximated as an ellipse.

The next static blockout (`npc-sampled-shirt-front.png`, `npc-sampled-shirt-side.png`, `npc-sampled-shirt-back.png`) samples the evaluated larger-body surface to clear the waist. Filtering vertices primarily weighted to the arms removed the previously oversized shoulder bulges in the front view. Side and back renders show the shell currently resembles a strapless tube: the neckline, shoulders and sleeves need to be modeled, and the garment still needs body morphs and rigging. This experiment is not a shipped asset.

An initial pair of shoulder panels floated above the body. Projecting onto the evaluated shoulder and aligning the panel ends to the torso's top ring removes the most obvious floating front edge in the static side render. The panel and torso are still separate meshes, the neckline and sleeves are unfinished, and hair/motion/morph intersections remain unverified.

The back view previously revealed skin poking through the shoulder panels. Rechecking body clearance after smoothing removes the visible poke-through in the latest static back render. The shoulder panels still are not joined to the torso, and clearance across body shapes and motion remains unverified.

The latest study combines the panels with the torso and adds bridge faces to the upper ring, then welds coincident vertices. The static front and back renders are usable for inspecting the shape, but the seam topology, neckline, sleeves, hair clearance, rigging and other body shapes are not yet verified. This temporary result is still excluded from the game.

The topology diagnostic initially detected 16 zero-area faces in those bridges. The study now removes those faces and loose edges: the latest run reports 976 faces, zero zero-area faces, zero non-manifold non-boundary edges, and 176 boundary edges. Some boundaries are expected for clothing openings, but these counts do not establish that all shoulder seams are closed or that there are no overlaps.

Boundary tracing identifies four isolated three-edge loops at the shoulder bridges in addition to larger neckline, hem and arm openings. A trial fill created zero-area faces, so it was removed; those bridge loops require a topology reconstruction rather than automatic hole filling.

The shoulder panel ends were subsequently rebuilt using actual torso ring vertices instead of bridging nearest points. The new diagnostic reports 864 faces, no zero-area faces, no non-manifold non-boundary edges, and four boundary components consistent with the hem, neckline and two arm openings; the four tiny seam loops are gone. Static back rendering shows the joined shape, but this does not prove there are no intersections or deformation issues during animation.

The study shell has now been bound experimentally using nearest body weights and rendered in neutral and with a single upper-arm rotation (`npc-shirt-rig-neutral.png` and `npc-shirt-rig-arm-test.png`). The test did not explode, but is only one simple pose, not a walk-cycle or clipping validation. The shell was built on a single larger body shape and has no shape keys; it cannot yet be used as a customizable game garment.

A stronger upper-arm rotation viewed from the side (`npc-shirt-rig-arm-side-test.png`) shows a skin-colored patch at the front edge of the arm opening. That opening and its weights need refinement; one pose does not establish walk-cycle compatibility.

Replacing single-nearest weights with a normalized blend of eight nearby body vertices reduced the skin patch in the same arm test, but did not eliminate it. The fit and deformation still need work before motion testing or game integration.

Increasing upper-torso clearance by 0.01 units did not eliminate the patch and made the opening bulkier; that trial was reverted. Further work needs locally fitted armhole topology or corrective deformation rather than uniformly inflating the torso.

The hair-hidden close-up (`npc-shirt-armhole-closeup.png`) shows a jagged split at the front of the armhole and a sharp transition at the upper chest. This confirms the defect needs local topology and weight work, rather than being only a hair or camera artifact.

A localized outward offset around the forward armhole did not visibly repair the split in the same close-up and was reverted. The opening needs reconstruction or a pose-specific corrective rather than another positional offset.

Widening the shoulder panel by 0.015 units likewise left the same split in the moved-arm close-up; the widening was reverted. The fit issue is not resolved by these simple adjustments.

## Sunflower dress: body coverage experiment

The purchased body shader has a clothes-opacity input. A private skin-only bake removes the baked-in black top from the neckline in the standing sunflower fitting (`outfit-sunflower-skin-only-review.png`). This is not applied in the game: coverage, animation, and body-shape changes must be checked before using the texture.

The four-frame walk review shows that the original body mask makes the raised leg appear detached in side view. Raising the mask boundary restores more of the leg but makes it visibly penetrate the skirt. Increasing thigh influence on the skirt hem to 85% does not resolve penetration and also distorts the fabric; both variants remain separate experiments and have not replaced the original fitting. A proper skirt deformation or corrective fitting is needed rather than treating either result as finished.

Applying the skin-only texture exclusively to upper-body polygons removes the baked-on top in the sunflower test while retaining the original texture below. However, the side render exposes a floating body fragment at the mask edge. Raising the upper mask boundary instead creates a conspicuous gap at the neckline. Neither experimental asset replaces the fitting; this calls for a garment-shaped mask rather than a height-only cut.

A narrower front-only mask still produced an obvious neckline gap. Lowering the mask exposed the underlying chest above the garment, revealing that the bodice itself does not cover the body reliably; this cannot be solved by changing the mask alone. That failed export and its review renders were removed, and the existing fitting remains unchanged. The bodice must be repositioned or rebuilt to provide coverage before any skin-only texture is considered for use.

A separate bodice experiment lifts the upper dress and moves its front outward, using the skin-only texture above the neckline. Standing front and profile renders show coverage and no visible black top. Four sampled walking poses also show the upper dress in place, but the original detached-leg issue remains visible in profile. The revised neckline is therefore still an experimental local asset, not a finished preview or a production outfit. Rebuild scripts: `scripts/blender-fit-sunflower-bodice-experiment.py` followed by `scripts/blender-sunflower-neckline-experiment.py` (after generating the private skin-only bake).

An additional skirt experiment moves the front hem outward, increases thigh influence and retains more of the upper leg. In four walk samples, the leg appears more connected than in the earlier mask, but small skin patches still protrude through the skirt. A stronger front offset makes the profile flare unnaturally and does not eliminate those patches. The more moderate version is reproducible with `scripts/blender-fit-sunflower-skirt-experiment.py`; neither is approved for production or checked against all body shapes and motions.

Using the moderate skirt shape with a mask cutoff of 0.65 reduces the visible poke-through in the sampled walk (`scripts/blender-fit-sunflower-skirt-mask65-experiment.py`). Running and sitting still reveal substantial skirt and leg separation in profile, so this candidate is not ready to replace the fitting. Those motions require pose-specific deformation or a different skirt rig, not just another static cutoff.

The current navy fitting was reviewed in contrasting body/garment colors through four sampled run and sit poses (`navy-current-run-*` and `navy-current-sit-*`). The trouser legs follow the pose and the sitting silhouette remains continuous in the side samples, but the shoulder openings and straps pull away during running, and the running view exposes a dark arm/mask discontinuity. These renders are diagnostic rather than a full texture or body-shape approval; retain fitting status.

A separate test blended up to 35% upper-arm influence into the upper outer straps. The sampled run views (`navy-strap-run-*`) do not show a clear improvement to the detached strap or arm discontinuity, so the existing navy fitting was not replaced. The remaining issue needs local inspection of the strap geometry and the underlying arm mask instead of another broad weight blend.

Reducing the arm-weight threshold used by the body mask from 0.15 to 0.03 leaves the dark upper-arm area essentially unchanged in the sampled front run (`navy-arm-mask-run-front.png`). This test does not establish its cause, but the area is not fixed by that broad mask adjustment. The alternative remains a local experiment and was not promoted.

The same dark upper-arm shape appears when sampling the run animation on the base rig with no outfit present. This narrows that particular issue to the character deformation, normals or diagnostic lighting rather than the navy garment or its body mask. The strap separation itself still needs its own fitting work. The temporary base-body diagnostic renders were removed.

Lowering and widening the upper navy strap tips in a local test caused portions of the straps to sink into the shoulder during the sampled run (`navy-strap-position-run-front.png`). The result is worse than the existing fit and was not promoted; more accurate shoulder-conforming geometry and weights are needed.

The neutral profile shows that the navy back strap forms a loop away from the back. A test moving that upper rear geometry closer to the body removes the floating loop in profile, but the standing back render shows the strap sinking beneath the skin. This test (`navy-back-strap-test-*`) is not suitable for the fitting. A geometry-aware fit must retain clearance over the whole shoulder rather than compressing the loop uniformly.

A separate projection experiment moves the upper rear strap toward nearby shoulder geometry with clearance (`scripts/blender-fit-navy-projected-strap-experiment.py`). Neutral side and back renders show a closer fit with the strap visible. Four sampled run poses show the straps remain visible, though their edges are uneven and other clipping and base-body issues remain. This is a candidate for further refinement, not a replacement for the fitting or proof of all-motion compatibility.

The same candidate was also inspected at four walking and sitting samples. The back straps remain visible in these diagnostic views, while an uneven back neckline remains. The candidate has its own local-only `/navy-strap-fitting` page so it can be compared without replacing `/navy-outfit-fitting`; it is not a completed NPC or shop outfit.

An experimental masked navy character export with body-shape controls was generated for an interactive shape review. Even after retaining only 13 body controls, the export is about 129 MB, so it is not exposed in the browser preview or used in the game. The existing separate garment morph study is about 6 MB; a practical review needs a smaller character host or a different mask strategy before testing the synchronized controls interactively.

The host contained 133 unused morph targets on an imported hair mesh. Removing those and omitting exported morph normals/tangents reduced the local host to about 20 MB while retaining all 13 body controls (`scripts/blender-build-navy-morph-host.py`). This is only the masked body and existing garment host; the separate morphing garment still needs to be attached and visually tested in the interactive review.

The projected-strap garment has now been separately extracted, given the same 13 experimental body morphs, and connected to `/navy-shape-fitting`. The local preview rig and morph synchronization test passes at sampled animation times; this is a technical check, not proof of visual fit over the full range of shapes and movements.

A standing render with moderate large hips, torso, and legs confirms the projected-strap garment follows these controls, but the baked-on base top remains visible above the navy neckline. A test lifting the upper garment partially hides it while raising the straps above the shoulders, so that test was not promoted. The neckline and strap must be adjusted separately or the underlying clothing texture handled safely.

A center-front-only lift (`navy-neckline-local-test-front.png`) keeps the straps at their previous height and reduces the visible base top, but does not conceal it completely. The candidate stays separate; neither full coverage nor movement and body-shape compatibility have been established.

A stronger center-front lift covers the base top in the standing front render while leaving the shoulder straps in place. Sampled walk, run and sit diagnostic views retain the raised neckline, though the sitting trousers show distortion and the body-shape range remains unverified. The local candidate can be compared at `/navy-neckline-fitting`; it does not replace the existing outfit or shape-study garment.

The raised-neckline candidate has been transferred to the experimental body-shape garment and connected to `/navy-shape-fitting`. In a standing render with moderate large hips, torso and legs, the raised neckline still covers the visible base top. Rig and synchronization checks pass; extreme shapes and animated shape combinations still require visual review, and the sitting trouser distortion remains unresolved.

The motion review can now attach the shape-enabled navy garment to the masked host and sample moderate large hips, torso and legs (`REVIEW_NAVY_SHAPES=1`). Four run and sit samples show that the raised neckline stays present, but the garment develops visible faceting across the enlarged torso and distortions around the seat in the sitting pose. These are diagnostic clay renders, not complete textured or extreme-shape verification.

Smoothing the transferred shape-key displacements over garment edges caused visible cracks at duplicated mesh seams. Averaging displacement across coincident vertices reduced but did not eliminate the cracks in the moderate standing render. Neither smoothed candidate was applied to the preview. The garment's split topology must be handled more carefully before displacement smoothing is usable.

Welding near-coincident vertices before transferring and smoothing the morphs still leaves visible dark seam artifacts in the same moderate standing view (`navy-weld-smooth-moderate.png`). This experiment was not applied to the fitting. The visual result suggests that simple coincident-vertex welding alone does not resolve the source topology or surface overlap.

Using 16 nearby body points instead of four for the morph transfer avoids the seam cracks introduced by mesh-edge smoothing, but the enlarged torso still shows visible faceting and the seated trousers remain distorted in sampled motion. This broader-transfer candidate was not substituted for the current shape preview.

## Jilbab hand review

The isolated jilbab render with the character hidden contains no hand or finger fragments (`jilbab-no-body-review.png`); the fragments visible beside the hands in the combined shape render therefore come from the character mesh or its deformation/masking rather than the outfit geometry. The optimized jilbab also consists of many disconnected surface pieces, so deleting components based solely on size would remove parts of the garment. The existing asset remains unchanged while the hand issue is investigated on the base character.

The mask's protected groups omitted the rig's `palm` and `f_` finger bone names. Adding them to the fitting builders and morph-review mask reconnects the fingers in a neutral jilbab render; the jilbab fitting has been rebuilt. A sampled walk still shows the arms and legs penetrating the loose garment, so this is a hand-mask fix, not a completed motion fit. Other outfit builders contain the correction but their existing generated fitting assets must be rebuilt and reviewed individually.

All ten local fitting assets have since been rebuilt with the corrected hand-group protection, and a mesh-presence check passes for each. This is not visual approval: their movement and coverage issues remain. The source checksum audit initially gave a false failure under Windows PowerShell 5 because the JSON array was treated as one nested item; explicit enumeration fixes it. Both PowerShell versions now verify all ten original textured/untextured pairs against the existing baseline.

For the jilbab, an experimental mask that hides more of the covered arms and legs reduces skin showing through the front of the drape during walking. The side view instead shows disconnected hands and feet because the sleeves and hem do not follow those extremities; the experiment was not promoted. The garment needs sleeves and skirt to deform with movement, in addition to a carefully fitted body mask.

Blending the outer cuffs toward the forearm bones improves cuff-to-hand alignment in sampled walking side views. Combining that blend with the broader mask still leaves the feet visibly detached from the skirt, so it remains a separate experiment (`scripts/blender-fit-jilbab-sleeve-experiment.py`) and is not ready to replace the fitting.

Increasing the lower hem's thigh influence in a follow-up experiment makes the front hem move with the stepping foot in sampled walking frames, but the side view still shows a detached rear foot and substantial stretching of the skirt. The candidate (`scripts/blender-fit-jilbab-hem-experiment.py`) needs further deformation and movement testing before it can replace the fitting.

A lower thigh influence of 35% reduces the hem stretch but leaves the forward and rear feet visibly detached in sampled side views. It was not promoted. This confirms that simply tuning a single thigh-weight blend does not solve the leg/hem motion.

Adding a separate lower-leg influence near the hem did not connect the feet in the sampled walking side view (`jilbab-shin-walk-side.png`). The candidate was not promoted. Further work should address the hem shape and body coverage together instead of only redistributing the existing weights.

Raising the lower body-mask boundary to retain more of the legs did not solve the walk: it produced visible cut-off lower-leg sections behind the skirt (`jilbab-lower-leg-walk-side.png`). The experiment was not promoted.

## Wide-leg ensemble review

After the finger-mask rebuild, sampled walking views show connected hands on the pants-and-top ensemble. Running still stretches the wide trouser legs and pulls hems away from the feet; sitting bends the trousers but needs further inspection. Raising the hem in a separate test improves clearance at some foot positions but does not remove the severe running distortion (`shopkeeper-b-short-hem-run-side.png`), so the existing fitting was not replaced.

The wax-dress coverage experiment hid more of the lower legs during walking, but the side view shows cut-off legs and detached feet (`wax-coverage-walk-side.png`). This mask was not applied. The long dress needs leg-aware deformation and carefully matched coverage rather than a height cutoff alone.

Raising the skirt's thigh influence to 70% in a separate coverage test moves the front hem with the leading leg, but the rear leg still looks severed from the side and the fabric stretches. The experiment was not promoted.

Increasing the wax skirt's front-to-back flare without changing the body mask still permits the thighs to pass visibly through the skirt in the sampled side walk. The altered silhouette was not promoted; a simple static flare does not provide enough clearance through the animation.

The optimized source preview (`outfit-catalog-wax.png`) shows a long narrow skirt with no obvious walking slit in its front view. That source silhouette constrains long steps and helps explain why simple weights and masking struggle; it does not by itself prove whether the mesh is watertight or rule out a slit elsewhere. The source is unchanged.

An inspection of a temporary welded copy of the optimized wax mesh found 259 disconnected components and 37,944 boundary edges, even at a 0.00001-unit merge tolerance. Those figures indicate fragmented topology and open edges, not that every boundary is an error. They reinforce the need to inspect and rebuild the relevant skirt sections before relying on automatic deformation; no source mesh was modified.

The same temporary inspection of the other optimized sources found component counts ranging from 2 for navy and 4 for shopkeeper-b to 1,336 for sunflower and 5,149 for beige. These are connectivity diagnostics at a fixed tiny weld tolerance; disconnected fabric details and intentional boundaries are included, so the counts are not a quality score. They do identify which meshes deserve closer topology inspection before more automatic smoothing or rigging. The first batch was discarded after detecting that the audit accidentally read the same file each time; the corrected batch reads each named asset.

On the beige source, increasing the temporary weld distance from 0.00001 to 0.001 reduced the component count from 5,149 to 2,144 but introduced 75 non-manifold non-boundary edges (versus zero in the smaller-tolerance inspection). A global merge risks damaging the dress and was not applied; local cleanup or retopology is needed.

## Browser size experiment

Reducing only the preview cornrow textures to 1024 pixels lowered a beige fitting copy from about 20 MB to 12 MB; its standing render remains recognizable. Blender's re-export changes vertex splitting on the body, so an index-based skinned-vertex equivalence check cannot validate the round trip. The copy was not substituted for the fitting. A correspondence-independent animation comparison and visual close-up check are needed before using this optimization across the outfit previews.

The comparison now matches sampled vertices by rest position instead of vertex index. Nine hair-bearing fitting copies passed sampled idle, walk, run and sit position comparisons, and the local preview API uses these smaller copies with a fallback to the original fitting. The beige endpoint was checked at 12,358,240 bytes. These are local preview optimizations, not visual approval of the garment fit or production NPC assets; close-up hair quality and real-device performance remain to be checked.

Hair preview optimization visual check: compared the original and 1024px hair-texture beige fitting renders at 700px head close-up; braid appearance remained visually close in this view. This is a single static view, not verification of every angle or device. Garment motion and clipping remain unresolved.

Navy side-weight experiment: removed opposite-leg influences from trouser vertices away from the center seam, then rendered four run samples from front, side, and back. The front view appears nearly unchanged versus the original fitting; this did not establish a meaningful improvement and the candidate was not promoted. The more difficult sitting and body-shape distortions still need correction.

Shopkeeper-b body-weight transfer experiment: replaced the custom trouser blend with nearby body weights and excluded opposite-leg influences. Four running poses still show severe stretching and hems enveloping or losing contact with the feet in the side render. This candidate is not promoted; body-weight transfer alone does not solve the wide-leg outfit.

The standard navy fitting now incorporates the previously reviewed raised center neckline and projected rear straps while preserving the corrected finger mask. Four sampled walk poses were rendered from front, side and back. A reduced preview was rebuilt (11,062,176 bytes); sampled skinned positions differ from the full fitting by at most 0.00000381 units. This improves the local preview, but does not resolve the sitting or shape-range issues.

Correction to the preceding navy update: reviewing the sitting profile shows the raised center neckline protruding conspicuously from the chest. The standard navy fitting and reduced preview have been reverted to the previous neckline and strap geometry; the separate candidate remains available for investigation. The regenerated reduced copy passes the sampled skinned-position comparison. Sunflower's existing bodice experiment also relies on a skin bake, so it should not be promoted without testing skin-tone compatibility.

A moderate navy neckline lift (half the earlier 0.09-unit lift) avoids the obvious projecting peak in the sampled sitting profile, but a textured standing close-up still exposes the base black top above the neckline. It is not a complete fix and remains an experiment; the standard fitting is unchanged.

Combining the moderate neckline with the existing skin-only bake hides the baked-on black top in a textured standing close-up. The separate local /navy-skin-fitting preview is available for motion review; the bake is a single skin tone and has not been validated with other tones, shapes, or all animations. It does not replace the standard fitting.

The navy skin-only candidate was sampled in four running poses: the straps still separate at the back in profile. A second skin-only bake using the pack's dark body and head source textures has been generated separately for future matching tests; it has not been applied or visually validated across the character. An initial output-path mistake overwrote the temporary light bake, which was immediately regenerated from the original source before producing the dark bake in its own directory.

Dark-tone navy skin-only test: applied the separately baked dark Head and Body textures to an isolated fitting. The standing textured render removes the black neckline but shows a conspicuous patch/seam across the upper chest and tone differences with the face. This is not ready for production; it demonstrates that baking additional colors alone is insufficient to ensure matching skin materials and continuous coverage.

Navy dark-skin seam investigation: merging the two material assignments after export and, separately, applying the skin-only texture directly to the entire body before the first export both leave the apparent upper-chest tonal patch in a standing render. This does not establish its cause; a simple material boundary is not sufficient to explain it. Neither test replaced the fitting.

Follow-up isolation of the dark direct-bake test: the apparent rectangular chest patch persists with the garment hidden, but disappears when the hanging cornrows are also hidden under the same lights. This points to hair shadowing as the main cause in this Blender render rather than proving a skin seam. Hair lighting/shadows and face-to-body tone still need browser and motion checks; the direct-bake candidate remains experimental.

The dark direct-bake navy candidate is now available at the local /navy-dark-skin-fitting page for interactive review. Its API returned HTTP 200 (19,082,912 bytes) and TypeScript passes. This does not establish real-device, animation, or body-shape quality.

Sunflower mask 0.82 experiment: keeping more thigh geometry visible reconnects the legs in four walking profile samples, but the thighs visibly penetrate the skirt during the stride. The experimental copy is not promoted; it confirms the garment needs pose-aware clearance as well as a less aggressive mask.

Sunflower follow-and-flare test: stronger thigh influence and additional front/back clearance keep the legs connected but still allow visible thighs through the skirt in sampled walking side views. The candidate stays separate; the fitting requires a more substantial garment deformation solution.

Brown jumpsuit walking review: the standard fitting's wide trouser hems move away from the feet. Raising shin influence to 100% in a separate candidate changes the bend but still leaves the hems displaced in sampled side views. It is not promoted; the trousers need a different fit or deformation strategy.

Jumpsuit ankle-length experiment: raising the lower hems modestly gives the feet more clearance in sampled walking side poses, but sampled running still shows the feet separated from the trousers and substantial leg deformation. The candidate remains separate; it is not a complete fit.

Combining shortened jumpsuit hems with stronger shin influence reduced the most obvious empty displaced hems in four running side samples, but the long loose trousers still distort and the hem/ankle connection needs textured and full-motion inspection. This remains an experimental candidate.

The shortened-hem, stronger-shin jumpsuit candidate was sampled through sitting. The side view keeps the feet near the hems, but the front seated view shows major distortion around the crotch and trouser legs. The candidate remains separate; it is not acceptable as a finished fitting.

Jumpsuit pelvis-weight experiment: reducing the leg influence near the centre seam does not visibly resolve the distorted crotch in the seated front samples. The candidate remains separate; this suggests that adjusting this weight alone is insufficient.

Combining the jilbab cuff blend with the original less-aggressive body mask still leaves arms and legs visibly passing through the drape in sampled walk views. The candidate was not promoted.

Following the user's decision to show only face and fingers, the covered jilbab fitting is the current local preview. Sampled sitting exposes a head/hood misalignment and intermittently obscures hands; a stronger upper-hood head-weight test did not clearly correct it and was not promoted. Running and seated fit remain unverified for release.

The current local jilbab fitting uses the face opening and increased rear hood clearance. The skull remains covered in sampled walking and sitting views, and the front-facing face remains visible; parts of the face and hands can still be obscured in turning poses. This is a basic fitting, not full animation verification.

Revised covered jilbab running review: four sampled front poses keep the face and body covered as intended, but hands can appear disconnected against the front of the drape, and the garment remains largely rigid around the legs. This is acceptable only as a basic local study, not a verified final animation fit.

Leopard dress walking check: the original body mask makes the upper legs appear detached. A less-aggressive mask reconnects them but exposes thighs through the dress during the stride, so the test was not promoted. The skirt requires a proper deformation or corrective fit.

Leopard dress increased leg-follow test still shows the thighs penetrating the skirt in sampled walking poses; the candidate was not promoted.

Leopard skirt body-weight transfer: direct nearby-body weights improve the sampled walking silhouette and avoid the disconnected-leg appearance, but sitting still causes significant distortions. Candidate remains experimental at /leopard-motion-fitting; no full-motion or textured visual approval.

Leopard clearance candidate: modestly widening the hem reduces visible thigh penetration in sampled running front views compared with the previous body-weight test. It changes the silhouette and sitting still distorts the skirt, so it is available only in the motion preview for review, not promoted to the main fitting.

Sunflower body-weight candidate: in sampled walking views, the legs remain connected and the skirt follows them, though the front and back of the skirt distort and some clipping remains. The candidate is exposed separately at /sunflower-motion-fitting; sitting, running, textures and shape variations are not yet validated.

Sunflower body-weight candidate fails sampled sitting and running views: the skirt folds through itself and exposes gaps. It remains experimental and is not suitable for live NPC use.

Sunflower blended-weight experiment reduces the skirt's outward flare in a sampled seated pose, but the fabric still collapses between the legs and the thighs penetrate it. The candidate remains separate; a corrective fit is still needed.

Burgundy body-weight candidate restores connected legs in sampled walking views; sitting still distorts and opens the skirt. The separate /burgundy-motion-fitting preview is experimental and does not replace the original fitting.

Burgundy body-weight candidate still shows thigh penetration in sampled running poses. The separate motion preview uses a reduced 12,676,944-byte copy; its sampled skinned positions match the full candidate within 0.00000382 units. Visual and movement defects remain.

Burgundy clearance candidate: widening the lower skirt modestly reduces but does not eliminate thigh penetration in sampled running poses. It changes the intended silhouette and has not passed sitting or textured review, so it remains separate.

Beige body-weight candidate reconnects legs in sampled walking profile compared with the baseline, but the skirt folds and clips around the thighs. Candidate is separate and still needs substantial motion work.

Beige body-weight test fails the seated front view: the skirt opens and folds sharply around the legs. It remains separate and does not meet the motion fitting requirement.

Shopkeeper-a current fitting: four sampled walking front views show the character's legs passing through the long skirt, and the sleeves do not follow the arms closely. This fitting needs garment-specific deformation and is not suitable for live use.

Shopkeeper-a increased thigh influence test still has pronounced leg penetration and deforms the hem during walking. It is not promoted.

Shopkeeper-a forearm blend changes the sleeve motion in sampled walking views, but the arms still do not consistently align and the legs continue to penetrate the skirt. The candidate is not promoted.

Source-pair UV inspection: each of the ten textured GLBs contains TEXCOORD_0; each untextured GLB's first mesh primitive lacks TEXCOORD_0. The pairs share index counts but have differing vertex counts, so they cannot be assumed to have interchangeable vertex or UV layouts. New fabric textures on untextured copies will require UV generation or transfer and visual validation; preserve both originals.

Navy untextured UV transfer experiment: transferring UVs from the optimized textured garment produced a UV-enabled candidate; a static front render with the original material looks coherent. This is only one view and one garment, and seam, distortion, back, animation and other outfits still need review. The source files remain unchanged.

Navy UV transfer: a better-lit back render looks close to the textured optimized source at full-outfit scale. This is not a seam-level or patterned-texture check; more UV validation is needed before applying it to the other nine outfits.

Wax-pattern UV transfer comparison: nearest-polygon transfer onto independently decimated untextured geometry introduces severe pattern smearing and discontinuities on the front compared with the optimized textured source. The transfer is unsuitable for patterned fabric, and the result is not promoted. Matching original topology/UVs or a fresh unwrap and texture rebake is required.

Wax neutral material experiment: removing the color texture from a copy of the textured optimized mesh retains UVs and produces a recolorable light material, but a faint version of the original pattern remains in its normal map. It is not a truly neutral fabric and remains a test. No original asset changed.

Wax clean neutral candidate: removing the old color and normal maps from a UV-preserving textured-mesh copy removes the visible patterned imprint in a static front render while retaining the modeled folds. This is a material study, not yet a rigged or production-ready color variant; surface and UV checks remain.
