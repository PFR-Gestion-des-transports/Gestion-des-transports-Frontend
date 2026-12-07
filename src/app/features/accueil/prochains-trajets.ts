import {
  Covoiturage,
  ReservationCovoiturage,
  ReservationVehicule,
} from '../../core/models/api.models';
import { depuisIsoLocal } from '../../core/utils/date-iso';
import { TypeTrajet } from '../../shared/libelles/libelles';

/** Trajet à venir ou en cours de l'utilisateur, prêt à afficher. */
export interface TrajetAVenir {
  /** Identifiant unique toutes sources confondues (pour le track du @for). */
  cle: string;
  type: TypeTrajet;
  debut: Date;
  /** Ville de départ, ou véhicule pour une réservation de véhicule de service. */
  depart: string;
  /** Ville d'arrivée ; null pour une réservation de véhicule de service. */
  arrivee: string | null;
  detail: string;
  /** Fin de la réservation de véhicule de service ; null pour un covoiturage. */
  fin: Date | null;
  lien: string;
}

/**
 * Rassemble les réservations de covoiturage (passager), les annonces (conducteur) et les
 * réservations de véhicule de service de l'utilisateur, garde celles qui ne sont ni terminées
 * ni annulées, et renvoie les `limite` premières par date de début.
 */
export function prochainsTrajets(
  reservationsCovoiturage: ReservationCovoiturage[],
  annonces: Covoiturage[],
  reservationsVehicule: ReservationVehicule[],
  limite: number,
): TrajetAVenir[] {
  const commePassager = reservationsCovoiturage
    .filter((r) => estActive(r.statut) && estCovoiturageActif(r.covoiturage))
    .map((r) => depuisReservationCovoiturage(r));
  const commeConducteur = annonces.filter(estCovoiturageActif).map(depuisAnnonce);
  const vehicules = reservationsVehicule
    .filter((r) => estActive(r.statutReservation))
    .map(depuisReservationVehicule);

  return [...commePassager, ...commeConducteur, ...vehicules]
    .sort((a, b) => a.debut.getTime() - b.debut.getTime())
    .slice(0, limite);
}

function estActive(statut: ReservationCovoiturage['statut']): boolean {
  return statut === 'PAS_COMMENCEE' || statut === 'COMMENCEE';
}

function estCovoiturageActif(covoiturage: Covoiturage): boolean {
  return covoiturage.statut === 'PAS_COMMENCER' || covoiturage.statut === 'EN_COURS';
}

function depuisReservationCovoiturage(reservation: ReservationCovoiturage): TrajetAVenir {
  const { covoiturage } = reservation;
  const { prenom, nom } = covoiturage.conducteur;
  return {
    cle: `passager-${reservation.id}`,
    type: 'passager',
    debut: depuisIsoLocal(covoiturage.dateHeureDebut),
    depart: covoiturage.adresseDepart.ville,
    arrivee: covoiturage.adresseArrivee.ville,
    detail: `Avec ${prenom} ${nom.charAt(0)}.`,
    fin: null,
    lien: `/covoiturages/${covoiturage.id}`,
  };
}

function depuisAnnonce(covoiturage: Covoiturage): TrajetAVenir {
  const places = covoiturage.nbrPlaceRestante;
  const s = places > 1 ? 's' : '';
  return {
    cle: `conducteur-${covoiturage.id}`,
    type: 'conducteur',
    debut: depuisIsoLocal(covoiturage.dateHeureDebut),
    depart: covoiturage.adresseDepart.ville,
    arrivee: covoiturage.adresseArrivee.ville,
    detail: places === 0 ? 'Complet' : `${places} place${s} restante${s}`,
    fin: null,
    lien: `/covoiturages/${covoiturage.id}`,
  };
}

function depuisReservationVehicule(reservation: ReservationVehicule): TrajetAVenir {
  const { vehicule } = reservation;
  return {
    cle: `vehicule-service-${reservation.id}`,
    type: 'vehicule-service',
    debut: depuisIsoLocal(reservation.dateHeureDebut),
    depart: `${vehicule.marque} ${vehicule.modele}`,
    arrivee: null,
    detail: vehicule.immatriculation,
    fin: depuisIsoLocal(reservation.dateHeureFin),
    lien: '/reservations',
  };
}
