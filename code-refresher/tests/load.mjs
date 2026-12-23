// The app's files are browser modules (.js), and this repository has no package.json to tell Node so.
// This reads them as text and hands them over as modules.
import { readFileSync } from 'node:fs';
const load = name => import(`data:text/javascript;base64,${readFileSync(new URL(`../${name}`, import.meta.url)).toString('base64')}`);
export const { lessons, parts } = await load('lessons.js');
export const { terms } = await load('terms.js');
