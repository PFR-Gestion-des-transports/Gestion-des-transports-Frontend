import { Vehicule } from '../../core/models/api.models';

/**
 * Ce que la page « Mes véhicules » expose au formulaire ouvert en modale (route enfant), pour
 * mettre sa liste à jour avec le véhicule renvoyé par le back, sans tout recharger.
 */
export abstract class ListeVehicules {
  /** Remplace le véhicule s'il est déjà dans la liste, sinon l'ajoute. */
  abstract enregistre(vehicule: Vehicule): void;
}
