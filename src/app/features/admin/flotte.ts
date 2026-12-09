import { Vehicule } from '../../core/models/api.models';

/**
 * Ce que la page « Véhicules de service » expose aux modales ouvertes par ses routes enfants,
 * pour mettre la flotte à jour avec la réponse du back sans tout recharger.
 */
export abstract class Flotte {
  /** Véhicule de la flotte déjà chargée, pour titrer une modale sans nouvel appel. */
  abstract vehicule(id: number): Vehicule | undefined;

  /** Remplace le véhicule s'il est déjà dans la flotte, sinon l'ajoute. */
  abstract enregistre(vehicule: Vehicule): void;

  /** Une réservation du véhicule vient d'être annulée : une réservation active de moins. */
  abstract reservationAnnulee(vehiculeId: number): void;
}
