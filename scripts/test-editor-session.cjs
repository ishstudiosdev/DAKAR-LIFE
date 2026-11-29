const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {linkCurrentSession} = require('./editor-session.cjs');
const load = require('./load-ts.cjs');
const {linkedCodexConversation} = load('lib/dakar-codex-conversation.ts');

(async () => {
  const original = process.cwd();
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'dakar-session-test-'));
  try {
    const home = path.join(directory, 'codex');
    const sessions = path.join(home, 'sessions', '2026', '11', '07');
    await fs.mkdir(sessions, {recursive:true});
    const a = 'session-opening-11111', b = 'session-opening-22222';
    for (const id of [a,b]) {
      await fs.writeFile(path.join(sessions, 'rollout-time-' + id + '.jsonl'), JSON.stringify({type:'response_item',payload:{type:'message',role:'user',content:[{type:'input_text',text:'Message from ' + id}]}}) + '\n');
    }
    // A newer unrelated chat must never win over the caller's identity.
    await fs.writeFile(path.join(sessions, 'rollout-latest-unrelated-session.jsonl'), 'Do not read this conversation.');
    process.chdir(directory);
    const env = {CODEX_HOME:home, CODEX_THREAD_ID:a, CODEX_SESSION_ID:b};
    await linkCurrentSession({env});
    let linked = await linkedCodexConversation({file:'unused',prefix:[]});
    assert.equal(linked.threadId,a);
    assert.equal(linked.messages[0].content,'Message from ' + a);
    const file = path.join(directory, '.local-data/editor-sync/link.json');
    const previous = JSON.parse(await fs.readFile(file,'utf8'));
    await fs.writeFile(file,JSON.stringify({...previous,summary:'Stale summary from A'}));
    // Simulate another launcher while the same server process stays alive.
    await linkCurrentSession({env:{CODEX_HOME:home,CODEX_SESSION_ID:b}});
    linked = await linkedCodexConversation({file:'unused',prefix:[]});
    assert.equal(linked.threadId,b);
    assert.equal(linked.messages[0].content,'Message from ' + b);
    assert.equal(linked.summary,'');
    const before = await fs.readFile(file,'utf8');
    await assert.rejects(linkCurrentSession({env:{CODEX_HOME:home}}),/Codex session/);
    await assert.rejects(linkCurrentSession({env:{CODEX_HOME:home,CODEX_THREAD_ID:'session-missing-33333'}}),/no conversation file/);
    await assert.rejects(linkCurrentSession({env:{CODEX_HOME:home,CODEX_THREAD_ID:'../../other-session'}}),/Invalid/);
    assert.equal(await fs.readFile(file,'utf8'),before,'failed linking preserves the last working link');
    console.log('Session linking: caller identity, session switching without restart, summary reset, exact conversation isolation, and failed-link preservation pass.');
  } finally {
    process.chdir(original);
    await fs.rm(directory,{recursive:true,force:true});
  }
})().catch(error => {console.error(error);process.exitCode=1;});
