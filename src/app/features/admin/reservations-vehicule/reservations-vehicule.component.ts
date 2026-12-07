import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ReservationVehiculeApiService } from '../../../core/api/reservation-vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import { ReservationVehicule } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { ConfirmationComponent } from '../../../shared/components/confirmation/confirmation.component';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { ModaleComponent } from '../../../shared/components/modale/modale.component';
import {
  CLASSE_PASTILLE_STATUT_RESERVATION,
  LIBELLES_STATUT_RESERVATION,
} from '../../../shared/libelles/libelles';
import { Flotte } from '../flotte';

type Vue = 'actives' | 'historique';

/**
 * Modale « Réservations d'un véhicule de service » (route enfant `:id/reservations`) : les
 * réservations en cours ou à venir, que l'administrateur peut annuler, ou tout l'historique.
 */
@Component({
  selector: 'app-reservations-vehicule',
  imports: [DatePipe, ConfirmationComponent, EtatChargementComponent, ModaleComponent],
  templateUrl: './reservations-vehicule.component.html',
  styleUrl: './reservations-vehicule.component.css',
})
export class ReservationsVehiculeComponent {
  private readonly reservationApi = inject(ReservationVehiculeApiService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly flotte = inject(Flotte, { optional: true });

  /** Paramètre :id de la route : le véhicule de service. */
  readonly id = input.required<string>();

  protected readonly vue = signal<Vue>('actives');
  protected readonly vues: { valeur: Vue; libelle: string }[] = [
    { valeur: 'actives', libelle: 'En cours et à venir' },
    { valeur: 'historique', libelle: 'Historique complet' },
  ];
  protected readonly libelles = LIBELLES_STATUT_RESERVATION;
  protected readonly pastilles = CLASSE_PASTILLE_STATUT_RESERVATION;
  protected readonly formatDate = 'EEE d MMM y · HH:mm';

  protected readonly reservations = rxResource({
    params: () => ({ id: Number(this.id()), vue: this.vue() }),
    stream: ({ params }) =>
      params.vue === 'actives'
        ? this.reservationApi.listerActivesParVehicule(params.id)
        : this.reservationApi.historiqueParVehicule(params.id),
  });
  // Le contenu projeté dans <app-etat-chargement> est évalué même en erreur, où value() lève.
  protected readonly liste = computed(() =>
    this.reservations.hasValue() ? this.reservations.value() : [],
  );
  protected readonly erreur = computed(() => this.reservations.error()?.message ?? null);

  protected readonly titre = computed(() => {
    const v = this.flotte?.vehicule(Number(this.id())) ?? this.liste()[0]?.vehicule;
    return v ? `Réservations · ${v.marque} ${v.modele} (${v.immatriculation})` : 'Réservations';
  });

  /** Réservation dont l'annulation attend confirmation. */
  protected readonly aAnnuler = signal<ReservationVehicule | null>(null);
  protected readonly annulationEnCours = signal(false);
  protected readonly erreurAnnulation = signal<string | null>(null);
  protected readonly titreAnnulation = computed(() => {
    const r = this.aAnnuler();
    return r ? `Annuler la réservation de ${r.utilisateur.prenom} ${r.utilisateur.nom} ?` : '';
  });

  protected fermer(): void {
    void this.router.navigate(['.'], { relativeTo: this.route.parent });
  }

  protected demanderAnnulation(reservation: ReservationVehicule): void {
    this.erreurAnnulation.set(null);
    this.aAnnuler.set(reservation);
  }

  protected abandonnerAnnulation(): void {
    this.aAnnuler.set(null);
  }

  protected confirmerAnnulation(): void {
    const reservation = this.aAnnuler();
    if (!reservation) {
      return;
    }
    this.annulationEnCours.set(true);
    this.erreurAnnulation.set(null);
    this.reservationApi
      .annuler(reservation.id)
      .pipe(finalize(() => this.annulationEnCours.set(false)))
      .subscribe({
        next: () => {
          this.aAnnuler.set(null);
          this.notification.succes('Réservation annulée.');
          this.flotte?.reservationAnnulee(Number(this.id()));
          this.reservations.update((liste = []) =>
            this.vue() === 'actives'
              ? liste.filter((r) => r.id !== reservation.id)
              : liste.map((r) =>
                  r.id === reservation.id ? { ...r, statutReservation: 'ANNULEE' } : r,
                ),
          );
        },
        error: (err: ApiError) => {
          if (err.status === 400 || err.status === 404) {
            this.erreurAnnulation.set(err.message);
          }
        },
      });
  }
}
