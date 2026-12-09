import {
  Covoiturage,
  ReservationCovoiturage,
  ReservationVehicule,
  Utilisateur,
  Vehicule,
} from '../models/api.models';

/** Données de test partagées par les specs (jamais importées par le code de l'application). */

export const moi: Utilisateur = {
  id: 1,
  prenom: 'Camille',
  nom: 'Martin',
  email: 'camille@exemple.fr',
  adresse: { id: 1, ville: 'Montpellier', rue: 'rue de la Loge', numeroRue: '1' },
  roles: ['COLLABORATEUR'],
};

export function covoiturage(
  id: number,
  debut: string,
  modif: Partial<Covoiturage> = {},
): Covoiturage {
  return {
    id,
    nbrPlaceInitial: 3,
    nbrPlaceRestante: 2,
    dateHeureDebut: debut,
    dureeMinutes: 60,
    adresseDepart: { id: 10, ville: 'Montpellier', rue: 'rue A', numeroRue: '1' },
    adresseArrivee: { id: 11, ville: 'Nîmes', rue: 'rue B', numeroRue: '2' },
    statut: 'PAS_COMMENCER',
    vehiculeId: 5,
    conducteur: { id: 2, prenom: 'Julien', nom: 'Roux' },
    ...modif,
  };
}

export const vehicule: Vehicule = {
  id: 7,
  immatriculation: 'FD-219-AB',
  marque: 'Peugeot',
  modele: '208',
  urlPhoto: '',
  co2Km: 100,
  nombreDePlace: 5,
  categorie: 'CITADINES_POLYVALENTES',
  motorisation: 'ESSENCE',
  estVehiculeService: true,
  statutVehicule: 'EN_SERVICE',
  utilisateurId: 99,
};

export function reservationCovoiturage(
  id: number,
  c: Covoiturage,
  statut: ReservationCovoiturage['statut'] = 'PAS_COMMENCEE',
): ReservationCovoiturage {
  return { id, covoiturage: c, utilisateur: moi, statut };
}

export function reservationVehicule(
  id: number,
  debut: string,
  statut: ReservationVehicule['statutReservation'] = 'PAS_COMMENCEE',
): ReservationVehicule {
  return {
    id,
    dateHeureDebut: debut,
    dateHeureFin: '2026-12-12T18:00:00',
    statutReservation: statut,
    utilisateur: moi,
    vehicule,
  };
}
