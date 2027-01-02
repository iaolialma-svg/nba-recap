/**
 * Date US des matches de "la nuit" : la veille, heure de New York.
 * Ex. lancé le 11 à 8 h 30 à Paris (2 h 30 à New York) ou à 20 h à Paris -> matches du 10.
 */
export function nightDate(now = new Date()) {
  const d = new Date(now.getTime() - 24 * 3600 * 1000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(d); // YYYY-MM-DD
}

const hourIn = (timeZone, now) => Number(
  new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(now),
);

/**
 * Faut-il lancer la mise à jour maintenant ?
 * @param events matches ESPN de la nuit
 * @param saved  fichier déjà publié pour cette nuit (ou null)
 */
export function shouldUpdate({ now, events, saved }) {
  if (!events.length) return { run: false, reason: 'aucun match cette nuit' };
  const isFinal = (e) => !!e.status?.type?.completed;
  const isOver = (e) => isFinal(e) || ['STATUS_POSTPONED', 'STATUS_CANCELED'].includes(e.status?.type?.name);
  const finals = events.filter(isFinal).length;
  const savedFinals = saved ? saved.games.filter((g) => g.status === 'final').length : -1;
  if (savedFinals >= finals) return { run: false, reason: 'nuit déjà en ligne' };
  // Juste après minuit à New York, ESPN n'a pas toujours fini de mettre à jour ses moyennes.
  if (hourIn('America/New_York', now) < 1) return { run: false, reason: 'trop tôt' };
  if (events.every(isOver)) return { run: true, reason: 'tous les matches sont terminés' };
  if (hourIn('Europe/Paris', now) >= 8) return { run: true, reason: '8 h passées à Paris, matches encore en cours' };
  return { run: false, reason: 'matches encore en cours' };
}
