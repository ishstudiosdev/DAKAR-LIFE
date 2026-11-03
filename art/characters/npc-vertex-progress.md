# Dakar character migration — local studies

The female studies use two fitted outfits, color variants and three existing hairstyles or a headwrap. They are not final bespoke wardrobe assets. The hijab experiment is intentionally hidden until refined. Male roles need an approved compatible base.

The headwrap is now included in the Marième NPC asset, so the two service roles that wear it can use the top-and-trousers template instead of automatically receiving Fatou's market dress. This separates those selections, but the cast still needs additional individually fitted outfits and head coverings to be considered fully dressed.

The café and La Pointe profiles initially resolved to identical clothing palettes in a static review. La Pointe now has a distinct teal-and-brown palette; automated design and asset checks pass. These are still variations of the same clothing and wrap meshes, and the updated palette needs live visual review.

The purchased female pack was rechecked for additional wardrobe meshes. Its source scene contains the base mesh, and its add-on includes clothing texture sets such as gym wear and swimwear rather than separate Senegalese dress or service-uniform meshes. Those textures may help sport roles, but do not provide the missing tailored garments.

The pack's gym-shirt texture is composited over the five existing body tones using `scripts/build-vertex-gym-study.py`; `scripts/blender-review-vertex-gym-study.py` renders one matched head/body tone from three angles. Female sport profiles using the Marième base now select this close-fitting top and shorts, with fallback to their existing outfit if a local gym texture is unavailable. NPC design, bounded motion and TypeScript checks pass. The restarted local preview server returned HTTP 200 for all five gym textures. These checks do not prove textured motion quality or replace live visual review. The source texture and output remain in ignored local data and must be provisioned on any other machine.

The teal, indigo and purple clothing variants were regenerated at a brighter intensity and rendered for comparison. The fallback exists in the loader but has not been tested through an interactive browser with a deliberately missing texture.

To regenerate the local sport textures when the purchased ZIP is stored elsewhere, run `python scripts/build-vertex-gym-study.py --pack "path/to/customisable_basemesh_addon.zip"` after provisioning the base skin textures. The pack and generated files remain local.

An isolated prototype now combines Fatou's wrap with the Marième outfit in `.local-data/vertex-pack/npc-independent-wrap-study.glb`. Front, side and back Blender renders are available there. The prototype demonstrates the two existing assets can be combined, but its fit across head shapes, skinning and walking still need verification before the renderer or city is changed.

A close-up with Wide Head at 0.5 and a single head-bone rotation (`npc-independent-wrap-wide-head.png` and `npc-independent-wrap-head-turn.png`) shows the wrap remains attached in those samples. This is not a full morph-range or walk-cycle test and does not verify hair/face intersections from every angle.

`node scripts/test-independent-wrap-study.cjs` now verifies the exported wrap shares the character's head bone and retains the Wide Head morph, then checks finite, bounded wrap positions at eight sampled walk frames for morph values 0, 0.5 and 1. This numerical check cannot detect subtle clipping or replace visual animation review.

A four-frame front-view clay contact sheet (`npc-independent-wrap-walk-sheet.png`) was rendered from the actual Three.js walk clip using `review-independent-wrap-walk.cjs` and `blender-review-independent-wrap-walk.py`. The wrap remains on the head in these samples. Because the sheet lacks textured materials and side/back views, it does not prove clearance in motion from all angles.

Additional side and back clay sheets (`npc-independent-wrap-walk-side.png`, `npc-independent-wrap-walk-back.png`) show the wrap attached in four sampled walk poses. The combination is now used by wrapped service profiles in Original Dakar. Numerical NPC motion, asset, design and TypeScript checks pass; live browser review and fine textured clipping checks remain outstanding.

Live gallery checks show Awa's independent wrap in a sampled walking pose and Fatou's market outfit in standing and walking views. Fatou's footwear can appear detached beneath the skirt because the covered-leg section is hidden; the skirt/leg transition needs a closer motion review and repair. These observations cover only sampled front views, not the whole cast or every animation frame.

An isolated `fatou-leg-study.glb` was generated with the lower leg mask beginning at 0.30 instead of 0.20. Its static front render shows more ankle above the shoes. The study is not yet integrated: walking and side/back views need to establish whether restoring those legs causes skirt clipping. Reproduce with environment variables `FATOU_LEG_MASK_MIN=0.30` and `FATOU_REVIEW_OUTPUT=fatou-leg-study.glb` when running `scripts/blender-fit-fatou-vertex.py`.

The revised leg study was sampled at four positions of the Fatou walk clip and rendered in front, side and back clay sheets (`fatou-leg-walk-*.png`). The framing was expanded to include the shoes, and the restored lower legs meet them in the sampled side poses. Hand/skirt intersections are still visible. These clay samples do not establish textured clearance through the full cycle, so the revised mask is not yet integrated.

A separate 90%-width skirt experiment (`fatou-narrow-walk-*.png`) still shows fingers crossing the skirt in sampled side views. It is not integrated; changing skirt width alone does not resolve the arm clearance.

The 0.30 leg-mask version was subsequently applied to the local Fatou NPC asset, with the former review GLB backed up as `fatou-review-before-leg-mask.glb`. A dedicated walk clip now moves the arms outward, and bounded-motion checks pass. A sampled live front view loads successfully, but the shoes remain partly obscured by the skirt; inspect the full textured cycle and additional views before calling the fit final.

| Character | Role | Current study | Hair | Status |
| --- | --- | --- | --- | --- |
| Awa | Café Touba, fataya et terrasse animée · Café Teranga | patterned dress | wrap | local study |
| Aïda | Transferts et services du quartier · Point Wave | top and trousers | puffs | local study |
| Marième | Coiffure, barbe et nouvelles du quartier · Salon Marième | top and trousers | bun | local study |
| Ibra | Tournois d’arcade et défis entre amis · Pixel Dakar | existing model / male base needed | not yet adapted | pending |
| Saliou | Figures, initiations et défis de skate · Parc des riders | existing model / male base needed | not yet adapted | pending |
| Rama | Jardin partagé et missions solidaires · Maison du jardin | top and trousers | puffs | local study |
| Sokhna | Ateliers d’écriture et commandes créatives · Librairie Baobab | top and trousers | cornrows | local study |
| Fatou | Épices, tissus et négociation au grand marché · Halles de Sandaga | patterned dress | wrap | local study |
| Ndeye | Créations sur mesure et tissus wax · Atelier Ndeye | top and trousers | bun | local study |
| Aziz | Sélections vinyles et sets de DJ · Disques Dakar | existing model / male base needed | not yet adapted | pending |
| Binta | Défis de cuisine et plats du marché · Cour des saveurs | top and trousers | bun | local study |
| Ousmane | Préparer et expédier les commandes locales · Teranga Express | existing model / male base needed | not yet adapted | pending |
| Adama | Objets d’art, peinture et commandes · Cour des artisans | existing model / male base needed | not yet adapted | pending |
| Daba | Chroniques locales et rencontres sur le toit · Radio Sandaga | top and trousers | bun | local study |
| Amy | Jus frais et petites missions de service · Bissap Club | top and trousers | puffs | local study |
| M. Diallo | Contrats professionnels et rencontres d’affaires · Tour Diallo | existing model / male base needed | not yet adapted | pending |
| Mamadou | Voitures, entretien et missions mécaniques · Garage Mamadou | existing model / male base needed | not yet adapted | pending |
| Aissatou | Prototypes, commandes numériques et projets tech · Dakar Innovation | top and trousers | bun | local study |
| Yacine | Contrats de design et campagnes de marque · Studio Atlantique | top and trousers | bun | local study |
| Mame | Déjeuners et service aux bureaux · Café des affaires | existing model / male base needed | not yet adapted | pending |
| Aminata | Missions publiques et entraide du quartier · Palais de la République | top and trousers | cornrows | local study |
| Khady | Cuisine de l’océan sur une terrasse panoramique · Restaurant La Pointe | patterned dress | wrap | local study |
| Moussa | Meubles et objets pour ton intérieur · Maison & Teranga | existing model / male base needed | not yet adapted | pending |
| Fadel | Initiation au surf et équilibre sur la planche · Plage de Ngor | existing model / male base needed | not yet adapted | pending |
| Lamine | Cours de surf et défis sur la corniche · Nautilus Surf Club | existing model / male base needed | not yet adapted | pending |
| Nabou | Sets en terrasse et soirées mbalax · Club de la Corniche | top and trousers | bun | local study |
| Malick | Reportages photo et portraits en bord de mer · Studio des vagues | existing model / male base needed | not yet adapted | pending |
| Mbaye | Pêche du jour et livraisons des pirogues · Marché aux poissons | existing model / male base needed | not yet adapted | pending |
| Doudou | Accueil des pirogues et paniers de la pêche du jour · Plage de Yoff | existing model / male base needed | not yet adapted | pending |
| Pape | Entraînement, lutte et tournois du quartier · Arène de Yoff | existing model / male base needed | not yet adapted | pending |
| Cheikh | Peinture et réparation des bateaux · Atelier des pirogues | existing model / male base needed | not yet adapted | pending |
| Aïcha | Coaching sportif sur la promenade · Yoff Sport | top and trousers | puffs | local study |
| Samba | Préparer les paniers et organiser la pêche · Coopérative lébou | existing model / male base needed | not yet adapted | pending |
| Coumba | Concerts, scène ouverte et soirées mbalax · Grand Théâtre | top and trousers | cornrows | local study |
| Tapha | Dibi et service après les spectacles · Dibiterie Chez Tapha | existing model / male base needed | not yet adapted | pending |
| Wally | Sessions d’enregistrement et jingles · Studio Mbalax | existing model / male base needed | not yet adapted | pending |
| Ndeye Fall | Cours de danse et répétitions de troupe · Maison du sabar | top and trousers | cornrows | local study |
| Moussa Sène | Projections et accueil du public · Cinéma Étoile | existing model / male base needed | not yet adapted | pending |
| Awa Diop | Préparation physique et pas de lutte sur le sable · Plage des champions | top and trousers | cornrows | local study |
| Selly | Expositions et commandes de portraits · Galerie des couleurs | top and trousers | bun | local study |
| Aminata | Rencontre dans le quartier · Habitant de Dakar | top and trousers | puffs | local study |
| Ousmane | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Mariama | Rencontre dans le quartier · Habitant de Dakar | top and trousers | cornrows | local study |
| Cheikh | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Bineta | Rencontre dans le quartier · Habitant de Dakar | top and trousers | cornrows | local study |
| Modou | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Astou | Rencontre dans le quartier · Habitant de Dakar | top and trousers | bun | local study |
| Babacar | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Rokhaya | Rencontre dans le quartier · Habitant de Dakar | top and trousers | cornrows | local study |
| Lamine | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Sokhna | Rencontre dans le quartier · Habitant de Dakar | top and trousers | puffs | local study |
| Abdou | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Yacine | Rencontre dans le quartier · Habitant de Dakar | top and trousers | bun | local study |
| Serigne | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Adja | Rencontre dans le quartier · Habitant de Dakar | top and trousers | cornrows | local study |
| Ibrahima | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Dieynaba | Rencontre dans le quartier · Habitant de Dakar | top and trousers | puffs | local study |
| Alioune | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Khadija | Rencontre dans le quartier · Habitant de Dakar | top and trousers | bun | local study |
| Samba | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Nogaye | Rencontre dans le quartier · Habitant de Dakar | top and trousers | cornrows | local study |
| Malick | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Penda | Rencontre dans le quartier · Habitant de Dakar | top and trousers | puffs | local study |
| Assane | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Oumar | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Seynabou | Rencontre dans le quartier · Habitant de Dakar | top and trousers | bun | local study |
| Thierno | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Marème | Rencontre dans le quartier · Habitant de Dakar | top and trousers | cornrows | local study |
| Boubacar | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Fanta | Rencontre dans le quartier · Habitant de Dakar | top and trousers | cornrows | local study |
| Djibril | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Ramatoulaye | Rencontre dans le quartier · Habitant de Dakar | top and trousers | cornrows | local study |
| Saliou | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Anta | Rencontre dans le quartier · Habitant de Dakar | top and trousers | bun | local study |
| El Hadji | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Maïmouna | Rencontre dans le quartier · Habitant de Dakar | top and trousers | bun | local study |
| Souleymane | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Ndella | Rencontre dans le quartier · Habitant de Dakar | top and trousers | puffs | local study |
| Idrissa | Rencontre dans le quartier · Habitant de Dakar | existing model / male base needed | not yet adapted | pending |
| Arame | Rencontre dans le quartier · Habitant de Dakar | top and trousers | bun | local study |
| Gran Badu | Guide d’accueil prévu · Accueil de Dakar · à placer | existing model / male base needed | not yet adapted | pending |
