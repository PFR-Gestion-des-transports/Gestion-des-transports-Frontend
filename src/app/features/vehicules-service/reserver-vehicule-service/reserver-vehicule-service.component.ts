import { formatDate } from '@angular/common';
import { Component, computed, inject, input, LOCALE_ID, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, of } from 'rxjs';
import { ReservationVehiculeApiService } from '../../../core/api/reservation-vehicule-api.service';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import { depuisIsoLocal, versIsoLocal } from '../../../core/utils/date-iso';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import {
  DatesReservationVehicule,
  FormulaireReservationVehiculeComponent,
} from '../../../shared/components/formulaire-reservation-vehicule/formulaire-reservation-vehicule.component';
import { ModaleComponent } from '../../../shared/components/modale/modale.component';
import { PlanningVehiculeComponent } from '../../../shared/components/planning-vehicule/planning-vehicule.component';
import { NotificationService } from '../../../core/notification/notification.service';
import { LIBELLES_CATEGORIE, LIBELLES_MOTORISATION } from '../../../shared/libelles/libelles';
import { chevauche, periodeParDefaut, VehiculesDisponibles } from '../vehicules-disponibles';

const FORMAT_DATE = 'EEE d MMM, HH:mm';

/**
 * Réservation d'un véhicule de service, en modale au-dessus de la liste (route `:id/reserver`).
 * Les dates partent de la période recherchée ; le planning du véhicule s'affiche dessous et une
 * réservation qui chevauche les dates choisies bloque l'envoi avant même d'appeler le back.
 */
@Component({
  selector: 'app-reserver-vehicule-service',
  imports: [
    EtatChargementComponent,
    FormulaireReservationVehiculeComponent,
    ModaleComponent,
    PlanningVehiculeComponent,
  ],
  templateUrl: './reserver-vehicule-service.component.html',
  styleUrl: './reserver-vehicule-service.component.css',
})
export class ReserverVehiculeServiceComponent {
  private readonly vehiculeApi = inject(VehiculeApiService);
  private readonly reservationApi = inject(ReservationVehiculeApiService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly locale = inject(LOCALE_ID);
  /** Page parente (absente si la modale est affichée seule, en test). */
  private readonly page = inject(VehiculesDisponibles, { optional: true });

  /** Paramètre :id de la route. */
  readonly id = input.required<string>();
  private readonly vehiculeId = computed(() => Number(this.id()));

  protected readonly vehicule = rxResource({
    params: () => this.vehiculeId(),
    stream: ({ params: id }) => {
      const connu = this.page?.vehicule(id);
      return connu ? of(connu) : this.vehiculeApi.recuperer(id);
    },
  });
  protected readonly vehiculeCharge = computed(() =>
    this.vehicule.hasValue() ? this.vehicule.value() : null,
  );
  protected readonly erreurVehicule = computed(() => this.vehicule.error()?.message ?? null);
  protected readonly titre = computed(() => {
    const v = this.vehiculeCharge();
    return v ? `Réserver la ${v.marque} ${v.modele}` : 'Réserver un véhicule de service';
  });
  protected readonly description = computed(() => {
    const v = this.vehiculeCharge();
    return v
      ? `${v.immatriculation} · ${v.nombreDePlace} places · ${LIBELLES_MOTORISATION[v.motorisation]} · ${LIBELLES_CATEGORIE[v.categorie]}`
      : '';
  });

  protected readonly planning = rxResource({
    params: () => this.vehiculeId(),
    stream: ({ params: id }) => this.reservationApi.listerActivesParVehicule(id),
  });
  /** Planning dans l'ordre chronologique. */
  protected readonly reservations = computed(() =>
    this.planning.hasValue()
      ? [...this.planning.value()].sort((a, b) => a.dateHeureDebut.localeCompare(b.dateHeureDebut))
      : [],
  );
  protected readonly erreurPlanning = computed(() => this.planning.error()?.message ?? null);

  protected readonly datesInitiales = computed<DatesReservationVehicule>(() => {
    const { debut, fin } = this.page?.periode() ?? periodeParDefaut();
    return { dateHeureDebut: versIsoLocal(debut), dateHeureFin: versIsoLocal(fin) };
  });
  /** Dates valides en cours de saisie (null tant qu'elles ne respectent pas les règles). */
  private readonly dates = signal<DatesReservationVehicule | null>(null);

  /** Réservations du planning qui chevauchent les dates choisies. */
  private readonly conflits = computed(() => {
    const dates = this.dates();
    if (!dates) {
      return [];
    }
    const choisie = {
      debut: depuisIsoLocal(dates.dateHeureDebut),
      fin: depuisIsoLocal(dates.dateHeureFin),
    };
    return this.reservations().filter((r) =>
      chevauche(
        { debut: depuisIsoLocal(r.dateHeureDebut), fin: depuisIsoLocal(r.dateHeureFin) },
        choisie,
      ),
    );
  });
  protected readonly idsEnConflit = computed(() => this.conflits().map((r) => r.id));

  protected readonly enCours = signal(false);
  private readonly erreurBack = signal<string | null>(null);
  protected readonly erreur = computed(() => {
    const conflit = this.conflits()[0];
    if (conflit) {
      return (
        `Déjà réservé par ${conflit.utilisateur.prenom} ${conflit.utilisateur.nom} du ` +
        `${this.date(conflit.dateHeureDebut)} au ${this.date(conflit.dateHeureFin)}. ` +
        'Choisissez d’autres dates ou un autre véhicule.'
      );
    }
    return this.erreurBack();
  });

  protected datesSaisies(dates: DatesReservationVehicule | null): void {
    this.dates.set(dates);
    this.erreurBack.set(null);
  }

  /** Retour à la liste, en gardant la période de l'URL. */
  protected fermer(): void {
    void this.router.navigate(['.'], {
      relativeTo: this.route.parent,
      queryParamsHandling: 'preserve',
    });
  }

  protected reserver(dates: DatesReservationVehicule): void {
    this.enCours.set(true);
    this.erreurBack.set(null);
    this.reservationApi
      .reserver({ vehiculeId: this.vehiculeId(), ...dates })
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: (reservation) => {
          const v = reservation.vehicule;
          this.page?.reserve(reservation);
          this.notification.succes(
            `${v.marque} ${v.modele} réservée du ${this.date(reservation.dateHeureDebut)} au ` +
              `${this.date(reservation.dateHeureFin)}. Retrouvez-la dans « Réservations ».`,
          );
          this.fermer();
        },
        error: (err: ApiError) => {
          if (err.status === 400 || err.status === 404 || err.status === 409) {
            this.erreurBack.set(err.message);
            // Une réservation a pu être prise entre-temps : on relit le planning.
            this.planning.reload();
          }
        },
      });
  }

  private date(valeur: string): string {
    return formatDate(valeur, FORMAT_DATE, this.locale);
  }
}
