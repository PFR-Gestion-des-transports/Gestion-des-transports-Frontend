import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CovoiturageApiService } from '../../../core/api/covoiturage-api.service';
import { ReservationCovoiturageApiService } from '../../../core/api/reservation-covoiturage-api.service';
import { ApiError } from '../../../core/http/api-error';
import { depuisIsoLocal } from '../../../core/utils/date-iso';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { LIBELLES_STATUT_COVOITURAGE } from '../../../shared/libelles/libelles';

interface EtatReservation {
  id: number;
  statut: 'enCours' | 'succes' | 'erreur';
  message?: string;
}

@Component({
  selector: 'app-detail-covoiturage',
  imports: [DatePipe, RouterLink, EtatChargementComponent],
  templateUrl: './detail-covoiturage.component.html',
  styleUrl: './detail-covoiturage.component.css',
})
export class DetailCovoiturageComponent {
  private readonly api = inject(CovoiturageApiService);
  private readonly reservations = inject(ReservationCovoiturageApiService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly action = signal<EtatReservation | null>(null);

  /** Paramètre :id de la route. */
  readonly id = input.required<string>();

  protected readonly identifiant = computed(() => {
    const valeur = this.id();
    const id = Number(valeur);
    return /^\d+$/.test(valeur) && Number.isSafeInteger(id) && id > 0 ? id : undefined;
  });
  protected readonly covoiturage = rxResource({
    params: () => this.identifiant(),
    stream: ({ params }) => this.api.recuperer(params),
  });
  protected readonly erreurChargement = computed(() => this.covoiturage.error()?.message ?? null);
  protected readonly trajet = computed(() => {
    const covoiturage = this.covoiturage.hasValue() ? this.covoiturage.value() : null;
    return covoiturage
      ? {
          ...covoiturage,
          depart: depuisIsoLocal(covoiturage.dateHeureDebut),
          etapes: [
            { libelle: 'Départ', adresse: covoiturage.adresseDepart },
            { libelle: 'Arrivée', adresse: covoiturage.adresseArrivee },
          ],
        }
      : null;
  });
  protected readonly libellesStatut = LIBELLES_STATUT_COVOITURAGE;
  // L'état de l'action concerne un seul trajet, même si Angular réutilise la page pour un autre id.
  private readonly actionCourante = computed(() =>
    this.action()?.id === this.identifiant() ? this.action() : null,
  );
  protected readonly enCours = computed(() => this.actionCourante()?.statut === 'enCours');
  protected readonly reservee = computed(() => this.actionCourante()?.statut === 'succes');
  protected readonly erreurReservation = computed(() => this.actionCourante()?.message ?? null);
  protected readonly indisponibilite = computed(() => {
    const trajet = this.trajet();
    if (!trajet) return null;
    if (trajet.statut !== 'PAS_COMMENCER')
      return 'Ce covoiturage n’est plus ouvert aux réservations.';
    return trajet.nbrPlaceRestante <= 0 ? 'Ce covoiturage est complet.' : null;
  });

  protected reserver(): void {
    const trajet = this.trajet();
    if (
      !trajet ||
      this.covoiturage.isLoading() ||
      this.enCours() ||
      this.reservee() ||
      this.indisponibilite()
    )
      return;
    const id = trajet.id;
    this.action.set({ id, statut: 'enCours' });
    this.reservations
      .reserver(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (reservation) => {
          if (this.action()?.id === id) this.action.set({ id, statut: 'succes' });
          if (this.identifiant() !== id) return;
          // Le nombre de places et le statut proviennent de la réponse du serveur.
          this.covoiturage.set(reservation.covoiturage);
        },
        error: (erreur: unknown) => {
          if (this.action()?.id !== id) return;
          const message =
            erreur instanceof ApiError && [400, 404, 409].includes(erreur.status)
              ? erreur.message
              : 'La réservation n’a pas abouti. Vous pouvez réessayer.';
          this.action.set({ id, statut: 'erreur', message });
        },
      });
  }
}
