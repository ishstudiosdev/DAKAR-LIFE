/**
 * Production load check: build, next start on :3002, Playwright measure, then stop.
 */
const { spawn, spawnSync } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.DAKAR_LOAD_PORT || 3002);
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = path.join(ROOT, 'artifacts/dakar-city/browser-load-production.json');

function waitForServer(ms = 120000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      const req = http.get(`${BASE}/game/dakar`, (res) => {
        res.resume();
        if (res.statusCode === 200) resolve();
        else if (Date.now() - start > ms) reject(new Error('Server not ready'));
        else setTimeout(tick, 500);
      });
      req.on('error', () => {
        if (Date.now() - start > ms) reject(new Error('Server not ready'));
        else setTimeout(tick, 500);
      });
    };
    tick();
  });
}

(async () => {
  console.log('Building…');
  const build = spawnSync('npm', ['run', 'build'], { cwd: ROOT, stdio: 'inherit', shell: true });
  if (build.status !== 0) process.exit(build.status ?? 1);

  const nextBin = require.resolve('next/dist/bin/next');
  console.log(`Starting production server on ${BASE}…`);
  const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT), '-H', '127.0.0.1'], {
    cwd: ROOT,
    stdio: 'pipe',
    env: { ...process.env },
  });
  let serverLog = '';
  server.stdout?.on('data', (c) => { serverLog += c; });
  server.stderr?.on('data', (c) => { serverLog += c; });

  const killServer = () => {
    if (server.killed || server.exitCode !== null) return;
    try {
      server.kill();
    } catch {}
  };
  process.on('exit', killServer);
  process.on('SIGINT', () => {
    killServer();
    process.exit(130);
  });

  try {
    await waitForServer();
    process.env.DAKAR_LOAD_BASE = BASE;
    process.env.DAKAR_LOAD_OUT = OUT;
    const checkFn = require('./check-dakar-load.js');
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    page.setDefaultTimeout(360000);
    try {
      const report = await checkFn(page);
      report.mode = 'production';
      console.log(JSON.stringify(report, null, 2));
    } finally {
      await browser.close();
    }
  } finally {
    killServer();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
