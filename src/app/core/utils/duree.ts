const HEURE_MS = 3_600_000;

/**
 * Durée lisible entre deux dates, arrondie à l'heure : « 1 jour », « 1 jour et 10 h »,
 * « 3 jours », « 6 h ». Chaîne vide si la fin n'est pas après le début.
 */
export function libelleDuree(debut: Date, fin: Date): string {
  const heures = Math.round((fin.getTime() - debut.getTime()) / HEURE_MS);
  if (heures <= 0) {
    return '';
  }
  const jours = Math.floor(heures / 24);
  const reste = heures % 24;
  const partieJours = jours > 0 ? `${jours} ${jours > 1 ? 'jours' : 'jour'}` : '';
  const partieHeures = reste > 0 ? `${reste} h` : '';
  return [partieJours, partieHeures].filter(Boolean).join(' et ');
}

/** Durée d'un trajet en minutes, lisible : « 45 min », « 1 h », « 1 h 30 ». */
export function libelleMinutes(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const reste = minutes % 60;
  return `${Math.floor(minutes / 60)} h${reste ? ` ${String(reste).padStart(2, '0')}` : ''}`;
}
