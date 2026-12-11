import {
  Categorie,
  Motorisation,
  Role,
  StatutCovoiturage,
  StatutReservation,
  StatutVehicule,
} from '../../core/models/api.models';

/** Libellés français des enums du back, pour les listes déroulantes et l'affichage. */
export const LIBELLES_CATEGORIE: Record<Categorie, string> = {
  MICRO_URBAINES: 'Micro-urbaine',
  MINI_CITADINES: 'Mini-citadine',
  CITADINES_POLYVALENTES: 'Citadine polyvalente',
  COMPACTES: 'Compacte',
  BERLINES_TAILLE_S: 'Berline taille S',
  BERLINES_TAILLE_M: 'Berline taille M',
  BERLINES_TAILLE_L: 'Berline taille L',
  SUV: 'SUV',
  TOUT_TERRAINS: 'Tout-terrain',
  PICK_UP: 'Pick-up',
};

export const LIBELLES_ROLE: Record<Role, string> = {
  COLLABORATEUR: 'Collaborateur',
  ADMINISTRATEUR: 'Administrateur',
};

export const LIBELLES_MOTORISATION: Record<Motorisation, string> = {
  ELECTRIQUE: 'Électrique',
  ESSENCE: 'Essence',
  HYBRIDE: 'Hybride',
};

export const LIBELLES_STATUT_VEHICULE: Record<StatutVehicule, string> = {
  EN_SERVICE: 'En service',
  EN_REPARATION: 'En réparation',
  HORS_SERVICE: 'Hors service',
};

export const LIBELLES_STATUT_COVOITURAGE: Record<StatutCovoiturage, string> = {
  PAS_COMMENCER: 'À venir',
  EN_COURS: 'En cours',
  TERMINE: 'Terminé',
  ANNULE: 'Annulé',
};

export const LIBELLES_STATUT_RESERVATION: Record<StatutReservation, string> = {
  PAS_COMMENCEE: 'À venir',
  COMMENCEE: 'En cours',
  TERMINEE: 'Terminée',
  ANNULEE: 'Annulée',
};

/** Paires { valeur, libelle } pour un <select>. */
export function options<T extends string>(
  libelles: Record<T, string>,
): { valeur: T; libelle: string }[] {
  return (Object.keys(libelles) as T[]).map((valeur) => ({ valeur, libelle: libelles[valeur] }));
}

/**
 * Rôle de l'utilisateur dans un trajet. Convention des pastilles (docs/direction-artistique.md) :
 * passager = `.pastille`, conducteur = `.pastille.bleu`, véhicule de service = `.pastille.jaune`.
 */
export type TypeTrajet = 'passager' | 'conducteur' | 'vehicule-service';

export const LIBELLES_TYPE_TRAJET: Record<TypeTrajet, string> = {
  passager: 'Passager',
  conducteur: 'Conducteur',
  'vehicule-service': 'Véhicule de service',
};

/**
 * Couleur de la pastille d'un statut de véhicule (docs/direction-artistique.md) :
 * en service = `.pastille`, en réparation = `.pastille.jaune`, hors service = `.pastille.rouge`.
 */
export const CLASSE_PASTILLE_STATUT_VEHICULE: Record<StatutVehicule, string> = {
  EN_SERVICE: '',
  EN_REPARATION: 'jaune',
  HORS_SERVICE: 'rouge',
};

/**
 * Couleur de la pastille d'un statut de réservation : à venir = `.pastille.bleu`, en cours =
 * `.pastille`, terminée = `.pastille.grise`, annulée = `.pastille.rouge`.
 */
export const CLASSE_PASTILLE_STATUT_RESERVATION: Record<StatutReservation, string> = {
  PAS_COMMENCEE: 'bleu',
  COMMENCEE: '',
  TERMINEE: 'grise',
  ANNULEE: 'rouge',
};

/**
 * Couleur de la pastille d'un statut de covoiturage, comme pour une réservation : à venir =
 * `.pastille.bleu`, en cours = `.pastille`, terminé = `.pastille.grise`, annulé = `.pastille.rouge`.
 */
export const CLASSE_PASTILLE_STATUT_COVOITURAGE: Record<StatutCovoiturage, string> = {
  PAS_COMMENCER: 'bleu',
  EN_COURS: '',
  TERMINE: 'grise',
  ANNULE: 'rouge',
};
