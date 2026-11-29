const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {randomUUID} = require('node:crypto');

/** Bind only the session that invoked the launcher; never guess from recent chats. */
async function linkCurrentSession({cwd = process.cwd(), env = process.env} = {}) {
  const threadId = env.CODEX_THREAD_ID || env.CODEX_SESSION_ID;
  if (!threadId) throw Error('Open the editor from a Codex session so it can link that conversation.');
  if (!/^[a-zA-Z0-9-]{10,100}$/.test(threadId)) throw Error('Invalid current Codex session ID.');
  const root = path.join(env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'sessions');
  async function find(directory) {
    const entries = await fs.readdir(directory, {withFileTypes: true});
    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith('-' + threadId + '.jsonl')) return path.join(directory, entry.name);
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const found = await find(path.join(directory, entry.name));
      if (found) return found;
    }
  }
  const rolloutPath = await find(root);
  if (!rolloutPath) throw Error('The opening Codex session has no conversation file yet. Retry in a moment.');
  const directory = path.join(cwd, '.local-data', 'editor-sync');
  await fs.mkdir(directory, {recursive: true});
  // A new conversation must not inherit a stale summary from the previous session.
  const link = {threadId, rolloutPath, linkedAt: new Date().toISOString(), linkedBy: 'editor-launcher'};
  const temporary = path.join(directory, 'link.' + randomUUID() + '.tmp');
  await fs.writeFile(temporary, JSON.stringify(link, null, 2) + '\n');
  await fs.rename(temporary, path.join(directory, 'link.json'));
  return link;
}

module.exports = {linkCurrentSession};
