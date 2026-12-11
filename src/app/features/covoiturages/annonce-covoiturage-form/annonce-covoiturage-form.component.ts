import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { finalize, forkJoin, of } from 'rxjs';
import { CovoiturageApiService } from '../../../core/api/covoiturage-api.service';
import { ReservationVehiculeApiService } from '../../../core/api/reservation-vehicule-api.service';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import { CreerCovoiturageRequest } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { estModifiable } from '../../../core/utils/covoiturage';
import { estReservationActive } from '../../../core/utils/statuts';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { LIBELLES_STATUT_COVOITURAGE } from '../../../shared/libelles/libelles';
import { FormulaireCovoiturageComponent } from './formulaire-covoiturage/formulaire-covoiturage.component';

const RETOUR = '/covoiturages/mes-annonces';

/**
 * Proposer un covoiturage (`/covoiturages/nouveau`) ou modifier le sien
 * (`/covoiturages/:id/modifier`). La page charge les données et envoie la requête ; le
 * formulaire est un composant à part. Une annonce qui n'est plus modifiable n'affiche pas le
 * formulaire.
 */
@Component({
  selector: 'app-annonce-covoiturage-form',
  imports: [DatePipe, RouterLink, EtatChargementComponent, FormulaireCovoiturageComponent],
  templateUrl: './annonce-covoiturage-form.component.html',
  styleUrl: './annonce-covoiturage-form.component.css',
})
export class AnnonceCovoiturageFormComponent {
  private readonly covoiturageApi = inject(CovoiturageApiService);
  private readonly vehiculeApi = inject(VehiculeApiService);
  private readonly reservationApi = inject(ReservationVehiculeApiService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);

  /** Paramètre :id de la route : absent en création, présent en modification. */
  readonly id = input<string>();

  protected readonly retour = RETOUR;
  protected readonly titre = computed(() =>
    this.id() ? 'Modifier le covoiturage' : 'Proposer un covoiturage',
  );

  /** Annonce à modifier (null en création), mes voitures en service et mes réservations actives. */
  protected readonly donnees = rxResource({
    params: () => ({ id: this.id() }),
    stream: ({ params: { id } }) =>
      forkJoin({
        covoiturage: id ? this.covoiturageApi.recuperer(Number(id)) : of(null),
        vehicules: this.vehiculeApi.mesVehiculesDisponibles(),
        reservations: this.reservationApi.mesReservations(),
      }),
  });
  // Le contenu projeté dans <app-etat-chargement> est évalué même en erreur, où value() lève.
  protected readonly charge = computed(() => {
    if (!this.donnees.hasValue()) {
      return null;
    }
    const { reservations, ...reste } = this.donnees.value();
    return {
      ...reste,
      reservations: reservations.filter((r) => estReservationActive(r.statutReservation)),
    };
  });
  protected readonly erreurChargement = computed(() => this.donnees.error()?.message ?? null);
  /** Annonce chargée qui ne peut plus être modifiée (commencée, annulée, ou départ dans moins de 24 h). */
  protected readonly verrouillee = computed(() => {
    const covoiturage = this.charge()?.covoiturage;
    return covoiturage && !estModifiable(covoiturage) ? covoiturage : null;
  });
  protected readonly libellesStatut = LIBELLES_STATUT_COVOITURAGE;

  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly libelleValider = computed(() => {
    if (this.enCours()) {
      return 'Enregistrement…';
    }
    return this.id() ? 'Enregistrer les modifications' : 'Publier le covoiturage';
  });

  protected annuler(): void {
    void this.router.navigateByUrl(RETOUR);
  }

  protected enregistrer(requete: CreerCovoiturageRequest): void {
    const id = this.id();
    this.enCours.set(true);
    this.erreur.set(null);
    (id ? this.covoiturageApi.modifier(Number(id), requete) : this.covoiturageApi.creer(requete))
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: () => {
          this.notification.succes(id ? 'Covoiturage modifié.' : 'Covoiturage publié.');
          void this.router.navigateByUrl(RETOUR);
        },
        error: (err: ApiError) => {
          if (err.status === 400 || err.status === 404 || err.status === 409) {
            this.erreur.set(err.message);
          }
        },
      });
  }
}
