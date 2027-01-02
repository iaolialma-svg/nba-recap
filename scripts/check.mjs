#!/usr/bin/env node
// Lancé à chaque déclenchement programmé : écrit run=true ou run=false pour le workflow,
// selon que la nuit NBA est prête et pas encore en ligne.
import { appendFile, readFile } from 'node:fs/promises';
import { fetchScoreboard } from './lib/espn.mjs';
import { nightDate, shouldUpdate } from './lib/night.mjs';

const now = new Date();
const date = nightDate(now);
let decision;
try {
  let saved = null;
  try {
    saved = JSON.parse(await readFile(new URL(`../public/data/days/${date}.json`, import.meta.url), 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const board = await fetchScoreboard(date.replaceAll('-', ''));
  decision = shouldUpdate({ now, events: board.events || [], saved });
} catch (err) {
  // Nouvel essai au prochain déclenchement.
  console.log(`::warning::Vérification impossible : ${err.message}`);
  decision = { run: false, reason: 'vérification impossible' };
}
console.log(`Nuit du ${date} : ${decision.run ? 'mise à jour' : 'rien à faire'} (${decision.reason}).`);
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `run=${decision.run}\n`);
