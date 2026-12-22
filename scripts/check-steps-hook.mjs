// Tests the check that runs by itself (.claude/hooks/check-steps.mjs), started the way Claude Code starts it.
// Run it after changing that script: node scripts/check-steps-hook.mjs
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const top = join(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(top, '.claude/hooks/check-steps.mjs');
const { givesSteps, missingFrom } = await import(script);
const folder = mkdtempSync(join(tmpdir(), 'check-steps-test-'));
let passed = 0, failed = 0, message = 0;
const ok = (what, good) => { good ? passed++ : failed++; if (!good) console.log('FAILED:', what); };

// Starts the script with this input. It must always end with 0, or Claude Code shows an error.
const run = (input, raw) => {
  const r = spawnSync('node', [script], { input: raw ?? JSON.stringify(input), encoding: 'utf8' });
  ok(`ends well: ${raw ?? input.hook_event_name}`, r.status === 0 && r.stderr === '');
  return r.stdout ? JSON.parse(r.stdout) : null;
};
const next = () => ({ session_id: 'test', prompt_id: `m${++message}`, scratchpad_dir: folder });
const wrap = (m, ask) => ({ ...m, hook_event_name: 'PreToolUse', tool_name: 'WrapUp', tool_input: { recap: 'x', ...(ask ? { ask } : {}) } });
const stop = (m, text) => ({ ...m, hook_event_name: 'Stop', stop_hook_active: false, last_assistant_message: text });
const STEPS = '1. Open https://example.com\n2. Click "Deploy."';

// Before an answer
let m = next(), r = run(wrap(m, 'Is it pasted?'));
ok('the first try is stopped', r?.hookSpecificOutput?.permissionDecision === 'deny' && r.hookSpecificOutput.hookEventName === 'PreToolUse');
ok('with the list', /official help pages/.test(r?.hookSpecificOutput?.permissionDecisionReason) && /isn't Dan saying no/.test(r.hookSpecificOutput.permissionDecisionReason));
ok('the second try goes through', run(wrap(m, 'Is it pasted?')) === null);
ok('and the third', run(wrap(m, 'Is it pasted?')) === null);
ok('the next message is stopped again', run(wrap(next(), 'Is it pasted?')) !== null);
ok('nothing asked, no stop', run(wrap(next())) === null);
ok('other tools go through', run({ ...wrap(next(), 'x'), tool_name: 'Bash' }) === null);
ok('helpers go through', run({ ...wrap(next(), 'x'), agent_id: 'a1' }) === null);

// After an answer
m = next(); r = run(stop(m, STEPS));
ok('steps without the lines', r?.decision === 'block' && /no "Checked:" and no "Not seen:" line/.test(r.reason));
ok('only once', run(stop(m, STEPS)) === null);
ok('also when another check stopped Claude first', run({ ...stop(next(), STEPS), stop_hook_active: true })?.decision === 'block');
ok('steps with both lines', run(stop(next(), '**Checked:** a\n\n**Not seen:** b\n\n' + STEPS)) === null);
ok('one line missing, only that one named', /no "Not seen:" line/.test(run(stop(next(), 'Checked: a\n' + STEPS))?.reason));
ok('no steps', run(stop(next(), 'Done. It works.')) === null);
ok('no answer at all', run({ ...next(), hook_event_name: 'Stop' }) === null);
m = next(); run(wrap(m, 'x')); ok('the two moments count apart', run(stop(m, STEPS))?.decision === 'block');

// When something is wrong, it does nothing
ok('nothing comes in', run(null, '') === null);
ok('nonsense comes in', run(null, '{"hook_event') === null);
const file = join(folder, 'not-a-folder'); writeFileSync(file, '');
ok('the mark can’t be written: no stop, or it would never end', run({ ...wrap(next(), 'x'), scratchpad_dir: file }) === null);
const unnamed = wrap({ session_id: `test${process.pid}`, scratchpad_dir: folder }, 'x');
ok('a message without a number is stopped', run(unnamed) !== null);
ok('and then goes through', run(unnamed) === null);

// What counts as steps for Dan
const steps = [STEPS, '1. **Check that it saved.** Reload https://example.com and scroll down to "Builds."', 'On your phone:\n1. Open the app.\n2. Tap "Save."',
  '1. In the Claude app, tap "Customize."\n2. Under "Connectors," tap "Notion."', '1) Go to https://example.com\n2) Sign in', '1. Open the planner.\n2. Tap “Let AI draft it.”',
  'When you can, open https://example.com and look for the date.', 'Next, go to [the settings page](https://example.com) and turn it off.',
  'Your next step is still to reload https://example.com and look for "Root directory."'];
const notSteps = ['', 'Done. It works.', '1. The heading "Projects" is too small.\n2. "Start here" reads like a button.\n3. The link to **Writing** is hard to see.',
  '1. The header is crowded. Fix: turn off the "Subscribe" button on phones.\n2. The photo is dark. Fix: a lighter one.', '1. Open with the "door" story\n2. Open with a question',
  'Which one?\n\nA. Open with a question.\nB. Open with the story.', '1. A dark page with "Projects" first\n2. A light page with "Writing" first',
  '1. Opened https://example.com and read it.\n2. Clicked through "Settings."', 'I\'ll open https://example.com after the merge.', '1. The page has a button to open "Settings."',
  'The file says:\n```\n1. Open https://example.com\n```', 'Cloudflare says:\n> 1. Open https://example.com and click **Deploy**.\n\nThat page is out of date.',
  '1. God opens the door ("I am the door," John 10:9)\n2. We choose "life"'];
for (const t of steps) ok(`steps: ${t.slice(0, 60)}`, givesSteps(t));
for (const t of notSteps) ok(`not steps: ${t.slice(0, 60)}`, !givesSteps(t));
for (const [t, n] of [['**Checked:** a\n**Not seen:** b', 0], ['**Checked**: a\n*Not seen*: b', 0], ['checked: a\nnot seen: nothing', 0], ['Checked: a', 1], ['I checked it: fine.', 2]]) ok(`lines: ${t}`, missingFrom(t).length === n);

// Is it turned on?
const settings = JSON.parse(readFileSync(join(top, '.claude/settings.json'), 'utf8'));
const on = event => (settings.hooks?.[event] ?? []).some(g => g.hooks.some(h => JSON.stringify(h).includes('.claude/hooks/check-steps.mjs')));
rmSync(folder, { recursive: true, force: true });
console.log(`${passed} passed, ${failed} failed. In .claude/settings.json: before an answer ${on('PreToolUse') ? 'on' : 'OFF'}, after an answer ${on('Stop') ? 'on' : 'OFF'}.`);
process.exit(failed ? 1 : 0);
