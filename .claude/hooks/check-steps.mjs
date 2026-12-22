// The check that runs by itself, behind "Check every step before Dan sees it" (CLAUDE.md).
// Dan asked for it on December 22, 2026: the written rule alone hadn't stopped Claude.
//
// Claude Code starts this script at two moments (.claude/settings.json turns it on; only Dan edits that file):
//   1. Before an answer that asks Dan for something (the WrapUp tool, with a question in it):
//      Claude is stopped once, with the list below. The second try goes through.
//   2. After an answer: if it gives steps and has no "Checked:" or "Not seen:" line,
//      Claude has to do the checks and send what's missing.
//
// It's a reminder at the right moment, not proof: whether the checking is done well is still up to Claude.
// It changes nothing in the project and stops Claude at most once at each moment for each message.
// If anything goes wrong in here, it does nothing, so it can't get in the way of the work.
// Its own test: node scripts/check-steps-hook.mjs. More about it: CLOUD-NOTES.md, "The automatic check."

import { closeSync, mkdirSync, openSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LIST = `Stopped once, on purpose, by the check Dan asked for (.claude/hooks/check-steps.mjs). It isn't Dan saying no.
This answer asks Dan for something. If it gives him anything to do, his rule comes first (CLAUDE.md, "Check every step before Dan sees it"). Each point is looked up now, not remembered:
1. Every button, box, setting and screen the answer names: what do ALL of that company's official help pages call it, and the notes, the old pull requests and his screenshots? Where they differ, his own screen wins, and he gets every name.
2. Walking through it as he would: what isn't there under the name he expects, and what looks almost the same?
3. What could go wrong in each step? The warning belongs inside that step.
4. Every link, address and value: tested from here. Whatever can be run: run.
5. Every fact: from a page opened in this session, or marked as not checked.
The answer then starts with "Checked:" (the pages opened for these steps, linked) and "Not seen:" (the screens Claude hasn't seen).
After that, call WrapUp again, and it goes through. If the answer gives him nothing to do, call it again right away.`;

const missingLines = lines => `Dan's rule (CLAUDE.md, "Check every step before Dan sees it"): an answer that gives him something to do starts with "Checked:" and "Not seen:". The answer he just got gives him steps and has no ${lines.map(l => `"${l}:"`).join(' and no ')} line (found by .claude/hooks/check-steps.mjs, the check he asked for).
What's needed now: the checks themselves, if they weren't done, then one short message with only what's missing: the line, and a correction for any step that turns out wrong. If the answer didn't give him anything to do, one short sentence is enough.`;

// ---- Does an answer give Dan something to do on a screen? ----

const VERB = '(?:open(?! with\\b)|go to|visit|reload|refresh|click|double-click|right-click|tap|press|type|paste|choose|select|turn (?:on|off)|switch (?:on|off)|sign in|log in|scroll|swipe|untick|uncheck|merge|install|download)';
const NAMED = '(?:https?://|\\]\\(|["“`]|\\*\\*)';                    // a link, or a name in quotes, code or bold
const START = '(?:^|[.:;,)*”"]\\s+|\\bthen\\s+|\\band\\s+)'; // where an instruction can begin
const tellsHim = new RegExp(`${START}\\**${VERB}\\b.*${NAMED}`, 'i');  // an action word, then what to do it with
const startsWithAction = new RegExp(`^\\**${VERB}\\b`, 'i');
const linkToOpen = /(?<!\b(?:i|i'll|i’ll|i can|i will|i could|i couldn't|i couldn’t|let me|claude can|claude will)\s)\b(?:open|go to|visit|reload|refresh)\s+(?:\[[^\]]*\]\(|<)?https?:\/\//i;

export function givesSteps(answer) {
  const text = answer.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/^\s*>.*$/gm, ''); // not what's inside code or a quotation
  const numbered = [...text.matchAll(/^\s*\d+[.)]\s+(.*)$/gm)].map(m => m[1]);
  const told = numbered.filter(line => tellsHim.test(line));
  // One such line without a link can be a fix in a list of problems, so it takes a second line to count.
  return told.some(line => /https?:\/\//.test(line)) || told.length > 1
    || (told.length === 1 && numbered.filter(line => startsWithAction.test(line)).length > 1)
    || linkToOpen.test(text);
}

export const missingFrom = answer => ['Checked', 'Not seen'].filter(l => !new RegExp(`\\b${l}[*_]*:`, 'i').test(answer));

// ---- The two moments ----

// True only the first time for this message. The mark is an empty file in the session's own temporary folder.
// If it can't be written, the answer is "not the first time": stopping without remembering it would never end.
function firstTime(moment, input) {
  const message = input.prompt_id ?? `ten-minutes-${Math.floor(Date.now() / 600000)}`;
  const mark = [input.session_id, message, moment].map(x => String(x).replace(/[^\w-]/g, '')).join('_');
  try {
    const folder = join(input.scratchpad_dir || tmpdir(), 'check-steps');
    mkdirSync(folder, { recursive: true });
    closeSync(openSync(join(folder, mark), 'wx'));
    return true;
  } catch { return false; }
}

export function decide(input) {
  if (input.agent_id) return null; // a helper's work goes to Claude, not to Dan
  if (input.hook_event_name === 'PreToolUse' && input.tool_name === 'WrapUp' && input.tool_input?.ask && firstTime('before', input))
    return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: LIST } };
  if (input.hook_event_name === 'Stop') {
    const answer = input.last_assistant_message ?? '';
    const missing = missingFrom(answer);
    if (missing.length && givesSteps(answer) && firstTime('after', input)) return { decision: 'block', reason: missingLines(missing) };
  }
  return null;
}

if (process.argv[1]?.endsWith('check-steps.mjs')) {
  try {
    const answer = decide(JSON.parse(readFileSync(0, 'utf8')));
    if (answer) process.stdout.write(JSON.stringify(answer));
  } catch { /* something odd came in: do nothing */ }
}
