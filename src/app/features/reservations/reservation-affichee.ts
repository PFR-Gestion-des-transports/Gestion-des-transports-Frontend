import {
  ModifierReservationVehiculeRequest,
  ReservationCovoiturage,
  ReservationVehicule,
  StatutReservation,
} from '../../core/models/api.models';
import { depuisIsoLocal } from '../../core/utils/date-iso';

/** Présentation commune aux deux listes, sans recalcul des statuts du back. */
export interface ReservationAffichee {
  id: number;
  type: 'covoiturage' | 'vehicule';
  titre: string;
  precision: string;
  debut: Date;
  fin: Date | null;
  statut: StatutReservation;
  lien: string | null;
  dates: ModifierReservationVehiculeRequest | null;
  annulable: boolean;
}

export function presenterCovoiturage(reservation: ReservationCovoiturage): ReservationAffichee {
  const trajet = reservation.covoiturage;
  return {
    id: reservation.id,
    type: 'covoiturage',
    titre: `${trajet.adresseDepart.ville} → ${trajet.adresseArrivee.ville}`,
    precision: `Conducteur : ${trajet.conducteur.prenom} ${trajet.conducteur.nom}`,
    debut: depuisIsoLocal(trajet.dateHeureDebut),
    fin: null,
    statut: reservation.statut,
    lien: `/covoiturages/${trajet.id}`,
    dates: null,
    annulable: reservation.statut === 'PAS_COMMENCEE',
  };
}

export function presenterVehicule(reservation: ReservationVehicule): ReservationAffichee {
  return {
    id: reservation.id,
    type: 'vehicule',
    titre: `${reservation.vehicule.marque} ${reservation.vehicule.modele}`,
    precision: `Immatriculation : ${reservation.vehicule.immatriculation}`,
    debut: depuisIsoLocal(reservation.dateHeureDebut),
    fin: depuisIsoLocal(reservation.dateHeureFin),
    statut: reservation.statutReservation,
    lien: null,
    dates: { dateHeureDebut: reservation.dateHeureDebut, dateHeureFin: reservation.dateHeureFin },
    annulable: reservation.statutReservation === 'PAS_COMMENCEE',
  };
}
