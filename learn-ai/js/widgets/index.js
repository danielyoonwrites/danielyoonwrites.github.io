// Which hands-on part goes with which name in the lessons.
import * as basic from './basic.js?v=1';
import * as words from './words.js?v=1';
import * as net from './net.js?v=1';
import * as play from './play.js?v=1';
import * as setup from './setup.js?v=1';
import * as write from './write.js?v=1';
import * as planner from './planner.js?v=1';
import * as start from './start.js?v=1';

const { pick, sort, spot, compare, build, guess, bars, trim, take } = basic;
const { machine, threeLines, pieces, map, near, leaning, uncover, pointer, inBook, bookCheck } = words;
const { nudge, train } = net;
const { scale, pull, rater, gamble, again, luck, blind, chat, quotes, keepers } = play;
const { parts, fall, lookup, orders, loop, odds, handoff, testpick, cost } = setup;

export const WIDGETS = {
  pick, sort, spot, compare, build, guess, bars, trim, take,
  machine, threeLines, pieces, map, near, leaning, uncover, pointer, inBook, bookCheck,
  nudge, train,
  scale, pull, rater, gamble, again, luck, blind, chat, quotes, keepers,
  parts, fall, lookup, orders, loop, odds, handoff, testpick, cost,
  request: write.request, standing: write.standing, retell: write.retell,
  paths: planner.paths, planner: planner.planner,
  apps: start.apps, rehearse: start.rehearse, jobs: start.jobs,
};

// Some parts have nothing to finish: they're only there to look at.
export const STILL = new Set(['bars', 'scale', 'quotes', 'take']);
