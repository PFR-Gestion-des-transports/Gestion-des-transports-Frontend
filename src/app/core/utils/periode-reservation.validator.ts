import { ValidatorFn } from '@angular/forms';
import { depuisChampDateHeure, depuisIsoLocal } from './date-iso';

/** Contrôles de saisie repris du back ; disponibilité et autorisation restent côté serveur. */
export const validerPeriodeReservation: ValidatorFn = (controle) => {
  const debut: unknown = controle.get('dateHeureDebut')?.value;
  const fin: unknown = controle.get('dateHeureFin')?.value;
  if (typeof debut !== 'string' || typeof fin !== 'string' || !debut || !fin) return null;
  const dateDebut = depuisIsoLocal(depuisChampDateHeure(debut));
  const dateFin = depuisIsoLocal(depuisChampDateHeure(fin));
  if (!Number.isFinite(dateDebut.getTime()) || !Number.isFinite(dateFin.getTime())) {
    return { datesInvalides: true };
  }
  if (dateDebut < new Date()) return { debutPasse: true };
  // Jours calendaires locaux, comme LocalDateTime.plusDays() côté Java.
  const minimum = new Date(dateDebut);
  minimum.setDate(minimum.getDate() + 1);
  const maximum = new Date(dateDebut);
  maximum.setDate(maximum.getDate() + 7);
  return dateFin < minimum || dateFin > maximum ? { dureeInvalide: true } : null;
};
