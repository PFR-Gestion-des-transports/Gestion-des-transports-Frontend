import { Covoiturage, StatutCovoiturage } from '../../../core/models/api.models';
import { depuisIsoLocal } from '../../../core/utils/date-iso';
import { libelleMinutes } from '../../../core/utils/duree';

/** Groupes de la page « Mes annonces ». « À venir » réunit les trajets à venir et en cours. */
export type CategorieAnnonce = 'a-venir' | 'passees' | 'annulees';

export const CATEGORIES_ANNONCE: { valeur: CategorieAnnonce; libelle: string }[] = [
  { valeur: 'a-venir', libelle: 'À venir' },
  { valeur: 'passees', libelle: 'Passées' },
  { valeur: 'annulees', libelle: 'Annulées' },
];

/** Le back refuse de modifier un covoiturage à moins de 24 h du départ. */
const DELAI_MODIFICATION_MS = 24 * 3_600_000;

const CATEGORIE_PAR_STATUT: Record<StatutCovoiturage, CategorieAnnonce> = {
  PAS_COMMENCER: 'a-venir',
  EN_COURS: 'a-venir',
  TERMINE: 'passees',
  ANNULE: 'annulees',
};

/** Annonce prête à afficher, avec les actions que le back accepte pour son statut. */
export interface AnnonceAffichee {
  id: number;
  depart: string;
  arrivee: string;
  dateDepart: Date;
  duree: string;
  statut: StatutCovoiturage;
  categorie: CategorieAnnonce;
  /** Places réservées dans l'application ou prises hors application. */
  placesPrises: number;
  placesInitiales: number;
  /** Une case par place proposée : true si elle est prise. */
  sieges: boolean[];
  /** Modifiable : à venir et à plus de 24 h du départ. */
  modifiable: boolean;
  /** À venir, mais à moins de 24 h du départ : le bouton Modifier est grisé. */
  modificationBloquee: boolean;
  annulable: boolean;
  /** Annulée, ou à venir sans place prise (sinon le back répond 409 : il faut l'annuler). */
  supprimable: boolean;
}

/** « 1 place prise », « 3 places prises » (0 au singulier, comme en français). */
export function libellePlacesPrises(nombre: number): string {
  return `${nombre} ${nombre > 1 ? 'places prises' : 'place prise'}`;
}

export function presenterAnnonce(covoiturage: Covoiturage, maintenant: Date): AnnonceAffichee {
  const dateDepart = depuisIsoLocal(covoiturage.dateHeureDebut);
  const aVenir = covoiturage.statut === 'PAS_COMMENCER';
  const loinDuDepart = dateDepart.getTime() - maintenant.getTime() > DELAI_MODIFICATION_MS;
  const placesPrises = Math.max(0, covoiturage.nbrPlaceInitial - covoiturage.nbrPlaceRestante);
  return {
    id: covoiturage.id,
    depart: covoiturage.adresseDepart.ville,
    arrivee: covoiturage.adresseArrivee.ville,
    dateDepart,
    duree: libelleMinutes(covoiturage.dureeMinutes),
    statut: covoiturage.statut,
    categorie: CATEGORIE_PAR_STATUT[covoiturage.statut],
    placesPrises,
    placesInitiales: covoiturage.nbrPlaceInitial,
    // Une annonce annulée n'a plus de passager : toutes ses places s'affichent libres.
    sieges: Array.from(
      { length: covoiturage.nbrPlaceInitial },
      (_, i) => covoiturage.statut !== 'ANNULE' && i < placesPrises,
    ),
    modifiable: aVenir && loinDuDepart,
    modificationBloquee: aVenir && !loinDuDepart,
    annulable: aVenir,
    supprimable: covoiturage.statut === 'ANNULE' || (aVenir && placesPrises === 0),
  };
}

/**
 * Annonces d'une catégorie : les trajets à venir du plus proche au plus lointain, les autres du
 * plus récent au plus ancien.
 */
export function annoncesDeCategorie(
  annonces: AnnonceAffichee[],
  categorie: CategorieAnnonce,
): AnnonceAffichee[] {
  const sens = categorie === 'a-venir' ? 1 : -1;
  return annonces
    .filter((a) => a.categorie === categorie)
    .sort((a, b) => sens * (a.dateDepart.getTime() - b.dateDepart.getTime()));
}
