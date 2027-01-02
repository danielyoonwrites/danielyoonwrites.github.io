// The example: the real story of the owner's video editor, taken from this repository's own history.
//
// Real: the finished tasks and their dates (the day each pull request was opened and the day it was merged,
//       Pacific time, from GitHub), the decisions and changes (video-editor/DECISIONS.md), and the steps that are
//       left (video-editor/SPEC.md, "Build plan," and PROGRESS.md, "Waiting on Dan"), as of December 21, 2026.
// Not real, and the app says so: how long each step that's left will take, what waits for what among them, the days
//       off and the numbers on the risks. Nobody ever wrote estimates, a due date or sprints for this project.
//
// When the video editor moves on, update the lists below. Never add anything that didn't happen.

import { cleanProject } from './store.js?v=10';

const PULL = 'https://github.com/danielyoonwrites/danielyoonwrites.github.io/pull/';

const FINISHED = [
  // pull request, name, part of, opened, merged, came after
  [110, 'Write the plan', 'The plan', '2026-11-02', '2026-11-02', []],
  [111, 'Test the hard part on the phone', 'The plan', '2026-11-02', '2026-11-02', [110]],
  [112, 'Put a look on one clip', 'Looks', '2026-11-02', '2026-11-02', [111]],
  [116, 'Add the Korean looks', 'Looks', '2026-11-02', '2026-11-02', [112]],
  [125, 'Add trim and speed', 'Trim and speed', '2026-11-02', '2026-11-02', [112]],
  [129, 'Add better sound', 'Sound', '2026-11-03', '2026-11-03', [125]],
  [137, 'Put the tabs in Dan’s order', 'The screens', '2026-11-03', '2026-11-03', [129]],
  [138, 'Put it on the Projects page', 'The screens', '2026-11-03', '2026-11-03', [112]],
  [139, 'Add one line of text', 'Text', '2026-11-03', '2026-11-03', [137]],
  [140, 'Plan the AI captions', 'Captions', '2026-11-03', '2026-11-03', [139]],
  [144, 'Build the captions server', 'Captions', '2026-11-03', '2026-11-03', [140]],
  [145, 'Switch the captions off for now', 'Captions', '2026-11-04', '2026-11-05', [144]],
  [146, 'Turn the tabs into buttons', 'The screens', '2026-11-05', '2026-11-05', [139]],
  [153, 'Finish the dark look', 'The screens', '2026-12-07', '2026-12-07', [146]],
  [154, 'Make the looks work in Safari', 'Looks', '2026-12-07', '2026-12-09', [153]],
  [166, 'Redesign the start screen', 'The screens', '2026-12-19', '2026-12-19', [153]],
];

const CHECKS = ['safari', 'sound', 'trim', 'text', 'screens', 'start', 'upload'];
const LEFT = [
  { id: 'shapes', name: 'Choose the shapes and the tab’s place', group: 'Shape and crop', who: 'Dan', days: 0.25 },
  { id: 'crop', name: 'Build shape and crop', group: 'Shape and crop', who: 'Claude', days: 1, needs: ['shapes'] },
  { id: 'tall', name: 'Make a tall video from a wide clip', group: 'Shape and crop', who: 'Dan', days: 0.25, needs: ['crop'], note: 'The check for this step, from the build plan.' },
  { id: 'start', name: 'Check the start screen', group: 'The screens', who: 'Dan', days: 0.25, needs: ['pr166'] },
  { id: 'safari', name: 'Check the looks in Safari', group: 'Looks', who: 'Dan', days: 0.25, needs: ['pr154'] },
  { id: 'screens', name: 'Check the finished look and the tabs', group: 'The screens', who: 'Dan', days: 0.25, needs: ['pr153', 'pr146'] },
  { id: 'text', name: 'Check the line of text', group: 'Text', who: 'Dan', days: 0.25, needs: ['pr139'] },
  { id: 'sound', name: 'Check the sound with a real voice', group: 'Sound', who: 'Dan', days: 0.25, needs: ['pr129'] },
  { id: 'trim', name: 'Check trim and speed', group: 'Trim and speed', who: 'Dan', days: 0.25, needs: ['pr125'] },
  { id: 'upload', name: 'Upload a private test to three apps', group: 'Looks', who: 'Dan', days: 0.25, needs: ['pr116'], note: 'Instagram, TikTok and YouTube. Note any that refuses the video.' },
  { id: 'clips', name: 'Build joining several clips', group: 'Several clips', who: 'Claude', days: 1, needs: ['tall'] },
  { id: 'join', name: 'Join three clips in a new order', group: 'Several clips', who: 'Dan', days: 0.25, needs: ['clips'], note: 'The check for this step, from the build plan.' },
  { id: 'week', name: 'Use it for a week', group: 'Final polish', kind: 'wait', days: 7, needs: ['join'] },
  { id: 'polish', name: 'Build the polish', group: 'Final polish', who: 'Claude', days: 1, needs: ['week', ...CHECKS] },
  { id: 'last', name: 'Check the polish', group: 'Final polish', who: 'Dan', days: 0.25, needs: ['polish'] },
  { id: 'done', name: 'Version 1 is finished', group: 'Final polish', kind: 'milestone', needs: ['last'] },
  { id: 'show', name: 'Make and show the captions', group: 'Captions', who: 'Claude', days: 1, needs: ['pr144'], status: 'hold' },
  { id: 'fix', name: 'Let a wrong word be fixed', group: 'Captions', who: 'Claude', days: 1, needs: ['show'], status: 'hold' },
];

const NOTES = [
  { type: 'decision', on: '2026-11-02', text: 'Make it for one phone first: Dan’s own, in Chrome. Everything it needs works there, and iPhones would have made it much harder.', link: PULL + 110 },
  { type: 'decision', on: '2026-11-02', text: 'Do the riskiest part first. Saving the finished video was the hard part, so it was tested on the phone before any screens were built.', link: PULL + 111 },
  { type: 'decision', on: '2026-11-02', text: 'Keep the videos on the phone. Nothing is uploaded.', link: PULL + 110 },
  { type: 'change', on: '2026-11-02', text: 'Better sound joins the plan, after trim and speed. Dan asked if the app could help with audio, too.', who: 'Dan', link: PULL + 116 },
  { type: 'change', on: '2026-11-03', text: 'Text moves ahead of shape and crop. Dan asked for it.', who: 'Dan', link: PULL + 139 },
  { type: 'change', on: '2026-11-03', text: 'AI captions join the plan, only for Dan.', who: 'Dan', link: PULL + 140 },
  { type: 'change', on: '2026-11-04', text: 'AI captions are off for now, “just to keep this simple.” The finished part is kept.', who: 'Dan', link: PULL + 145 },
  { type: 'issue', on: '2026-12-07', text: 'Safari doesn’t draw the Korean looks on a playing video. Fixed: there, the app draws them itself.', who: 'Claude', closed: true, link: PULL + 154 },
  { type: 'risk', on: '2026-12-21', text: 'One of the three apps may refuse the video, so how it’s made would have to change.', chance: 1, impact: 3, plan: '' },
  { type: 'risk', on: '2026-12-21', text: 'Making a longer video may be slow on the phone, so it could be a pain to use.', chance: 2, impact: 2, plan: '' },
];

export function exampleProject(now) {
  const p = cleanProject({
    id: 'example', example: true, name: 'Video editor', start: '2026-11-02', due: null, workdays: [1, 2, 3, 4, 5], daysOff: ['2026-12-25', '2027-01-01'],
    goal: 'I can join three clips in a new order, make a tall video from a wide one, and save it on my phone.',
    tasks: [
      ...FINISHED.map(([n, name, group, startedOn, doneOn, after]) => ({ id: `pr${n}`, name, group, who: 'Claude', status: 'done', startedOn, doneOn, needs: after.map(a => `pr${a}`), link: PULL + n })),
      ...LEFT,
    ],
    notes: NOTES,
  });
  return { ...p, asOf: '2026-12-21', openedOn: now };
}

// What the app says about it, in "What’s real here?"
export const REAL = [
  'The finished tasks and their dates. Each one is a finished piece of work on GitHub, with the day it was opened and the day it went live. The building before that wasn’t timed.',
  'The decisions and changes in Notes.',
  'The steps that are left, from the project’s own build plan on December 21, 2026.',
];
export const NOT_REAL = [
  'How long each step left will take. Nobody wrote estimates. A building step gets one day, because each finished one was opened and went live on the same day. A check gets a quarter of a day. That’s called [estimating by analogy|analogous].',
  'What waits for what among the steps left, the two days off, and the numbers on the risks.',
  'Sprints and a due date. This project never had either.',
];
