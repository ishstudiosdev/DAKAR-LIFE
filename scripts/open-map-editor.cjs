const path = require('node:path');
const fs = require('node:fs');
const net = require('node:net');
const {spawn} = require('node:child_process');
const {linkCurrentSession} = require('./editor-session.cjs');

async function main() {
  const args = process.argv.slice(2);
  const option = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
  const city = option('--city') || 'merged';
  const port = Number(option('--port') || 3000);
  if (!['dakar', 'dakar2', 'partner', 'merged'].includes(city)) throw Error('Unknown editor map.');
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Invalid local port.');
  const cwd = path.resolve(__dirname, '..');
  const link = await linkCurrentSession({cwd});
  console.log('Editor linked to opening Codex session ' + link.threadId);
  if (args.includes('--link-only')) return;
  const base = 'http://127.0.0.1:' + port;
  const url = base + '/dev/map' + (city === 'dakar' ? '' : '/' + city);
  const listening = await new Promise(resolve => {
    const socket = net.connect({host: '127.0.0.1', port});
    const finish = value => { socket.destroy(); resolve(value); };
    socket.once('connect', () => finish(true));
    socket.once('error', () => finish(false));
    socket.setTimeout(1500, () => finish(false));
  });
  if (!listening) {
    if (process.platform === 'win32') {
      // Start a hidden Windows process independently of the launcher's handles.
      const quote = value => "'" + value.replace(/'/g, "''") + "'";
      const command = 'Start-Process -FilePath ' + quote(process.execPath)
        + ' -ArgumentList ' + quote('"' + require.resolve('next/dist/bin/next') + '" dev --hostname 127.0.0.1 --port ' + port)
        + ' -WorkingDirectory ' + quote(cwd) + ' -WindowStyle Hidden'
        + ' -RedirectStandardOutput ' + quote(path.join(cwd, '.local-data', 'editor-server.stdout.log'))
        + ' -RedirectStandardError ' + quote(path.join(cwd, '.local-data', 'editor-server.stderr.log'));
      await new Promise((resolve, reject) => {
        const starter = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '$ErrorActionPreference = "Stop"; ' + command], {windowsHide:true, stdio:'ignore'});
        starter.once('error', reject);
        starter.once('exit', code => code === 0 ? resolve() : reject(Error('Could not start the hidden editor server (' + code + ').')));
      });
    } else {
    const log = fs.openSync(path.join(cwd, '.local-data', 'editor-server.stdout.log'), 'a');
    const errors = fs.openSync(path.join(cwd, '.local-data', 'editor-server.stderr.log'), 'a');
    const child = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'dev', '--hostname', '127.0.0.1', '--port', String(port)], {cwd, detached: true, windowsHide: true, stdio: ['ignore', log, errors]});
    child.on('error', error => { console.error(error.message); process.exitCode = 1; });
    child.unref(); fs.closeSync(log); fs.closeSync(errors);
    }
  }
  const deadline = Date.now() + 120000;
  let ready = false;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(base + '/api/dev/map/codex/context', {signal: AbortSignal.timeout(10000)});
      const context = await response.json();
      if (!response.ok) throw Error(context.error || 'Editor context unavailable.');
      if (context.threadId !== link.threadId) throw Error('Another session opened the editor meanwhile.');
      ready = true; break;
    } catch (error) {
      if (error.message === 'Another session opened the editor meanwhile.') throw error;
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  if (!ready) throw Error('Local editor did not become ready. Check .local-data/editor-server.stderr.log.');
  const response = await fetch(base + '/api/dev/map/codex', {signal:AbortSignal.timeout(20000)});
  const status = await response.json();
  if (!response.ok || !status.authenticated) throw Error('Conversation linked, but the editor cannot access your Codex sign-in. Start its local server under your signed-in Windows account, then run this launcher again. ' + (status.message || status.error || ''));
  if (!args.includes('--no-open')) {
    const command = process.platform === 'win32' ? 'powershell.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
    const browserArgs = process.platform === 'win32' ? ['-NoProfile', '-NonInteractive', '-Command', "Start-Process '" + url + "'"] : [url];
    await new Promise((resolve, reject) => {
      const child = spawn(command, browserArgs, {windowsHide: true, stdio: 'ignore'});
      child.once('error', reject);
      child.once('exit', code => code === 0 ? resolve() : reject(Error('Could not open the browser (' + code + ').')));
    });
  }
  console.log('Editor ready: ' + url);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
