import { Utilisateur } from '../../core/models/api.models';

/**
 * Ce que la page « Utilisateurs » expose à la modale de modification (route enfant), pour mettre
 * la liste à jour avec la réponse du back sans tout recharger.
 */
export abstract class Annuaire {
  /** Remplace l'utilisateur dans la liste. */
  abstract enregistre(utilisateur: Utilisateur): void;
}
