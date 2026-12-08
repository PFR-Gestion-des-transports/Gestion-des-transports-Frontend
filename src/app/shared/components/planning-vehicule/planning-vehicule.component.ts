import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { ReservationVehicule } from '../../../core/models/api.models';
import {
  CLASSE_PASTILLE_STATUT_RESERVATION,
  LIBELLES_STATUT_RESERVATION,
} from '../../libelles/libelles';

/**
 * Liste des réservations d'un véhicule de service : qui, quand, statut. Sert au planning avant
 * une réservation (réservations qui chevauchent les dates choisies mises en évidence) et à la
 * modale d'administration (bouton « Annuler » sur les réservations pas encore commencées).
 */
@Component({
  selector: 'app-planning-vehicule',
  imports: [DatePipe],
  templateUrl: './planning-vehicule.component.html',
  styleUrl: './planning-vehicule.component.css',
})
export class PlanningVehiculeComponent {
  readonly reservations = input.required<ReservationVehicule[]>();
  /** Identifiants des réservations qui chevauchent les dates choisies. */
  readonly enConflit = input<readonly number[]>([]);
  /** Affiche « Annuler » sur les réservations pas encore commencées. */
  readonly annulable = input(false);
  readonly annuler = output<ReservationVehicule>();

  protected readonly libelles = LIBELLES_STATUT_RESERVATION;
  protected readonly pastilles = CLASSE_PASTILLE_STATUT_RESERVATION;
  protected readonly formatDate = 'EEE d MMM y · HH:mm';
}
