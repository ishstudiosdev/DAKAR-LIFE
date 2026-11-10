/**
 * Headless load check for Original Dakar. Needs: npm run dev (port 3000) and playwright chromium.
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const http = require('node:http');
const ROOT = path.resolve(__dirname, '..');
const checkFn = require('./check-dakar-load.js');

function probePort(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/game/dakar`, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(2500, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function resolveBase() {
  if (process.env.DAKAR_LOAD_BASE) return process.env.DAKAR_LOAD_BASE;
  for (const port of [3001, 3000, 3002]) {
    if (await probePort(port)) return `http://127.0.0.1:${port}`;
  }
  return 'http://127.0.0.1:3000';
}

(async () => {
  process.env.DAKAR_LOAD_BASE = await resolveBase();
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  page.setDefaultTimeout(360000);
  try {
    const report = await checkFn(page);
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
