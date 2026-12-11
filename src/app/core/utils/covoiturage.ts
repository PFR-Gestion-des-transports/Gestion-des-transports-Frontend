import { ValidatorFn } from '@angular/forms';
import { Covoiturage, ReservationVehicule } from '../models/api.models';
import { depuisChampDateHeure, depuisIsoLocal } from './date-iso';
import { estReservationActive } from './statuts';

const MINUTE_MS = 60_000;
const HEURE_MS = 3_600_000;

/** Règles du back (CovoiturageService) : durée de 1 min à 24 h, pas de modification à moins de 24 h. */
export const DUREE_MIN_MINUTES = 1;
export const DUREE_MAX_MINUTES = 1440;
export const DELAI_MODIFICATION_HEURES = 24;

/** Arrivée estimée : départ + durée. */
export function finEstimee(debut: Date, dureeMinutes: number): Date {
  return new Date(debut.getTime() + dureeMinutes * MINUTE_MS);
}

/** Dernier moment où le conducteur peut encore modifier son annonce (24 h avant le départ). */
export function limiteModification(depart: Date): Date {
  return new Date(depart.getTime() - DELAI_MODIFICATION_HEURES * HEURE_MS);
}

/** Le back n'accepte un PUT que sur un covoiturage à venir, jusqu'à 24 h avant son départ. */
export function estModifiable(covoiturage: Covoiturage, maintenant = new Date()): boolean {
  return (
    covoiturage.statut === 'PAS_COMMENCER' &&
    maintenant <= limiteModification(depuisIsoLocal(covoiturage.dateHeureDebut))
  );
}

/** Réservation active qui couvre tout le trajet : condition du back pour un véhicule de service. */
export function reservationCouvre(
  reservation: ReservationVehicule,
  debut: Date,
  fin: Date,
): boolean {
  return (
    estReservationActive(reservation.statutReservation) &&
    depuisIsoLocal(reservation.dateHeureDebut) <= debut &&
    depuisIsoLocal(reservation.dateHeureFin) >= fin
  );
}

/**
 * Champ datetime-local : départ dans le futur, et au moins `delaiHeures` après maintenant
 * (24 h pour une modification, comme le back).
 */
export function departApres(delaiHeures: number): ValidatorFn {
  return (controle) => {
    const valeur: unknown = controle.value;
    if (typeof valeur !== 'string' || !valeur) return null;
    const depart = depuisIsoLocal(depuisChampDateHeure(valeur));
    if (!Number.isFinite(depart.getTime())) return { dateInvalide: true };
    const ecart = depart.getTime() - Date.now();
    return ecart > 0 && ecart >= delaiHeures * HEURE_MS ? null : { departTropTot: true };
  };
}
