import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LIBELLES_STATUT_RESERVATION } from '../../../shared/libelles/libelles';
import { ReservationAffichee } from '../reservation-affichee';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'app-liste-reservations',
  styleUrl: './liste-reservations.component.css',
  templateUrl: './liste-reservations.component.html',
})
export class ListeReservationsComponent {
  readonly reservations = input.required<ReservationAffichee[]>();
  readonly lienRecherche = input.required<string>();
  readonly annuler = output<ReservationAffichee>();
  readonly modifier = output<ReservationAffichee>();
  protected readonly libellesStatut = LIBELLES_STATUT_RESERVATION;
}
