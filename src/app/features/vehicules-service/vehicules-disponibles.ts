import { ReservationVehicule, Vehicule } from '../../core/models/api.models';

/** Période de réservation choisie (heure locale). */
export interface Periode {
  debut: Date;
  fin: Date;
}

/** Heure de début proposée par défaut, le lendemain. */
const HEURE_DEBUT_PAR_DEFAUT = 8;

/** Demain 8 h → après-demain 8 h : la plus courte réservation permise (1 jour). */
export function periodeParDefaut(maintenant: Date = new Date()): Periode {
  const debut = new Date(maintenant);
  debut.setDate(debut.getDate() + 1);
  debut.setHours(HEURE_DEBUT_PAR_DEFAUT, 0, 0, 0);
  const fin = new Date(debut);
  fin.setDate(fin.getDate() + 1);
  return { debut, fin };
}

/** Même règle que le back : deux périodes se chevauchent si chacune commence avant la fin de l'autre. */
export function chevauche(a: Periode, b: Periode): boolean {
  return a.debut < b.fin && a.fin > b.debut;
}

/**
 * Ce que la page « Véhicules de service » expose à la modale de réservation (route enfant) :
 * la période recherchée, les véhicules déjà chargés et la mise à jour de la liste après une
 * réservation, sans tout recharger.
 */
export abstract class VehiculesDisponibles {
  abstract periode(): Periode;
  abstract vehicule(id: number): Vehicule | undefined;
  abstract reserve(reservation: ReservationVehicule): void;
}
