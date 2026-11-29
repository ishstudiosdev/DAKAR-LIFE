/** Measure Original Dakar interactive vs full load (requires local dev server). */
module.exports = async (page) => {
  const base = process.env.DAKAR_LOAD_BASE || `http://127.0.0.1:${process.env.PORT || 3000}`;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const today = new Date().toISOString().slice(0, 10);
  await page.addInitScript((today) => {
    localStorage.setItem(
      'dakarlife-player',
      JSON.stringify({
        username: 'Load QA',
        joined: true,
        introSeen: true,
        homeVisited: true,
        neighborhood: 'centre-ville',
        lastRentDate: today,
        lastLoginDate: today,
        balance: 50000,
        xp: 1000,
        reputation: 500,
        hunger: 90,
        energy: 90,
        hygiene: 90,
        fun: 90,
        social: 90,
      }),
    );
  }, today);
  const navStart = Date.now();
  await page.goto(`${base}/game/dakar?inspect=1`, { waitUntil: 'domcontentloaded' });
  await page.locator('canvas').waitFor({ timeout: 120000 });
  await page.waitForFunction(
    () => {
      const s = window.__THREE_GAME_DIAGNOSTICS__?.state;
      return s?.ready && typeof s.interactiveMs === 'number' && s.interactiveMs > 0;
    },
    { timeout: 180000 },
  );
  const interactiveAt = Date.now() - navStart;
  const interactive = await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__.state);
  await page.waitForFunction(
    () => typeof window.__THREE_GAME_DIAGNOSTICS__?.state?.worldCompleteMs === 'number' &&
      window.__THREE_GAME_DIAGNOSTICS__.state.worldCompleteMs > 0,
    { timeout: 360000 },
  );
  const complete = await page.evaluate(() => window.__THREE_GAME_DIAGNOSTICS__.state);
  const report = {
    wallInteractiveMs: interactiveAt,
    engineInteractiveMs: interactive.interactiveMs,
    engineWorldCompleteMs: complete.worldCompleteMs,
    coreLoadMs: complete.coreLoadMs,
    deferredMs: complete.deferredMs,
    deferredTimedOut: complete.deferredTimedOut,
    farCellsLoaded: complete.farCellsLoaded,
    farCellsTotal: complete.farCellsTotal,
    farCellsCompleteMs: complete.farCellsCompleteMs,
    renderAtInteractive: interactive.render,
    renderAtComplete: complete.render,
    npcs: complete.npcs,
    base: process.env.DAKAR_LOAD_BASE,
  };
  const fs = require('node:fs');
  const path = require('node:path');
  const out =
    process.env.DAKAR_LOAD_OUT ||
    path.join(process.cwd(), 'artifacts/dakar-city/browser-load.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ measured: new Date().toISOString(), ...report }, null, 2) + '\n');
  if (errors.length) throw new Error(errors.join('; '));
  if (interactiveAt > 90000) throw new Error('Interactive wall time exceeded 90s: ' + interactiveAt);
  if (typeof interactive.interactiveMs === 'number' && interactive.interactiveMs > 55000) {
    throw new Error('Engine interactive exceeded 55s: ' + interactive.interactiveMs);
  }
  if (complete.deferredTimedOut) throw new Error('Deferred world load hit the 180s safety timer');
  return report;
};
