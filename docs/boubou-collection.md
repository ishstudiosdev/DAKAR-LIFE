# Limited boubou collection

Six original embroidery designs, three male and three female cuts. Each design has three independently owned color editions:

| Color tier | VCFA | Total pieces per design/color |
| --- | ---: | ---: |
| Signature | 15,000 | 100 |
| Alternate jewel color (ivory for Teranga) | 25,000 | 50 |
| White prestige | 40,000 | 25 |

Total supply: 1,050 pieces. One of each color per wardrobe. Owners may re-equip sold-out editions for free. Numbered receipts are saved with the player.

`lib/boubou-catalog.ts` is the shared source for prices, edition sizes, IDs, colors, cuts and embroidery. `characterBody` and `CharacterRig` render the collection in portraits and the world. The shop preview uses the real Pixi rig, with front/left/right/back and walking controls. Purchases never change the character's gender or hair. Ndar includes a matching moussor.

The collection is integrated with the current city's action poses: embroidered
sleeves and hands follow eating, work, exercise, washing, phone and wave gestures.
The newer rear-head and complete-face fixes remain in use. The preview caps its
resolution at 1.5, animates at 20 FPS and pauses while the document is hidden.

## Scope of stock enforcement

This checkout supports the current local demo server. All browsers using that server share `.local-data/clothing-editions-v1.json`. A filesystem lock serializes sales across Node workers; atomic replacement persists the ledger; retries return the original receipt without consuming more stock. Corrupt ledgers fail closed. Do not delete the ledger to restart the game. A lock left behind by an interrupted process intentionally blocks purchases until an operator verifies no writer remains.

The demo economy and player saves are still client-side. This is not a secure payment/entitlement system. Limited checkout deliberately closes when a production build or Supabase configuration is used. Before public launch, move stock, authenticated ownership and the wallet debit into one atomic database transaction. A local file cannot enforce a global cap across separately deployed servers or ephemeral hosting.

An interrupted checkout persists a pending debit. Reopening the shop and choosing “Reprendre mon achat” resumes the same receipt without charging again. A rejected sale refunds the exact debit. Keep both the local save and its demo wardrobe cookie for recovery.

## Verification

Run `node scripts/test-clothing-shop.cjs`, `node scripts/test-limited-clothing.cjs`, `node scripts/test-character-art.cjs`, and `node node_modules/typescript/bin/tsc --noEmit --incremental false`.

The stock stress test writes only to a uniquely created OS temporary directory, never the game ledger. Engine renders are outside the repository in `DakarLife-previews/boubous/integrated-*-directions.png`.
