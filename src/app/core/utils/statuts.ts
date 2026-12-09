import { Covoiturage, StatutReservation } from '../models/api.models';

/** Réservation (covoiturage ou véhicule de service) ni terminée ni annulée. */
export function estReservationActive(statut: StatutReservation): boolean {
  return statut === 'PAS_COMMENCEE' || statut === 'COMMENCEE';
}

/** Covoiturage à venir ou en cours. */
export function estCovoiturageActif(covoiturage: Covoiturage): boolean {
  return covoiturage.statut === 'PAS_COMMENCER' || covoiturage.statut === 'EN_COURS';
}
