import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Observable } from 'rxjs';
import { ReservationCovoiturageApiService } from '../../../core/api/reservation-covoiturage-api.service';
import { ReservationVehiculeApiService } from '../../../core/api/reservation-vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import { ModifierReservationVehiculeRequest } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { ConfirmationComponent } from '../../../shared/components/confirmation/confirmation.component';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { ModaleComponent } from '../../../shared/components/modale/modale.component';
import { ListeReservationsComponent } from '../liste-reservations/liste-reservations.component';
import {
  presenterCovoiturage,
  presenterVehicule,
  ReservationAffichee,
} from '../reservation-affichee';
import { FormulaireReservationVehiculeComponent } from '../../../shared/components/formulaire-reservation-vehicule/formulaire-reservation-vehicule.component';

type Onglet = 'covoiturages' | 'vehicules';

@Component({
  selector: 'app-mes-reservations',
  imports: [
    ConfirmationComponent,
    EtatChargementComponent,
    ModaleComponent,
    ListeReservationsComponent,
    FormulaireReservationVehiculeComponent,
  ],
  templateUrl: './mes-reservations.component.html',
  styleUrl: './mes-reservations.component.css',
})
export class MesReservationsComponent {
  private readonly covoiturageApi = inject(ReservationCovoiturageApiService);
  private readonly vehiculeApi = inject(ReservationVehiculeApiService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tabCovoiturages =
    viewChild.required<ElementRef<HTMLButtonElement>>('tabCovoiturages');
  private readonly tabVehicules = viewChild.required<ElementRef<HTMLButtonElement>>('tabVehicules');

  protected readonly onglet = signal<Onglet>('covoiturages');
  protected readonly covoiturages = rxResource({
    stream: () => this.covoiturageApi.mesReservations(),
  });
  protected readonly vehicules = rxResource({ stream: () => this.vehiculeApi.mesReservations() });
  protected readonly ressource = computed(() =>
    this.onglet() === 'covoiturages' ? this.covoiturages : this.vehicules,
  );
  protected readonly erreurChargement = computed(() => this.ressource().error()?.message ?? null);
  protected readonly liste = computed(() => {
    if (this.onglet() === 'covoiturages') {
      return this.covoiturages.hasValue()
        ? this.covoiturages.value().map(presenterCovoiturage)
        : [];
    }
    return this.vehicules.hasValue() ? this.vehicules.value().map(presenterVehicule) : [];
  });
  protected readonly lienRecherche = computed(() =>
    this.onglet() === 'covoiturages' ? '/covoiturages' : '/vehicules-service',
  );
  protected readonly idOnglet = computed(() => `onglet-${this.onglet()}`);
  protected readonly titreListe = computed(() =>
    this.onglet() === 'covoiturages' ? 'Mes places réservées' : 'Mes véhicules de service réservés',
  );

  protected readonly aAnnuler = signal<ReservationAffichee | null>(null);
  protected readonly aModifier = signal<ReservationAffichee | null>(null);
  protected readonly enCours = signal(false);
  protected readonly erreurAction = signal<string | null>(null);
  protected readonly titreModification = computed(
    () => `Modifier la réservation : ${this.aModifier()?.titre ?? ''}`,
  );
  protected readonly messageAnnulation = computed(() => {
    const reservation = this.aAnnuler();
    return reservation?.type === 'vehicule'
      ? `Annuler la réservation de ${reservation.titre} ? Les covoiturages prévus avec ce véhicule pendant cette réservation seront également annulés.`
      : `Annuler votre place pour ${reservation?.titre ?? ''} ? Elle sera de nouveau disponible pour les autres passagers.`;
  });

  protected changerOnglet(onglet: Onglet): void {
    this.onglet.set(onglet);
  }

  protected naviguerOnglets(evenement: KeyboardEvent): void {
    let suivant: Onglet;
    switch (evenement.key) {
      case 'ArrowLeft':
      case 'ArrowRight':
        suivant = this.onglet() === 'covoiturages' ? 'vehicules' : 'covoiturages';
        break;
      case 'Home':
        suivant = 'covoiturages';
        break;
      case 'End':
        suivant = 'vehicules';
        break;
      default:
        return;
    }
    evenement.preventDefault();
    this.changerOnglet(suivant);
    const bouton = suivant === 'covoiturages' ? this.tabCovoiturages() : this.tabVehicules();
    bouton.nativeElement.focus();
  }

  protected demanderAnnulation(reservation: ReservationAffichee): void {
    if (this.enCours()) return;
    this.erreurAction.set(null);
    this.aAnnuler.set(reservation);
  }

  protected demanderModification(reservation: ReservationAffichee): void {
    if (this.enCours()) return;
    this.erreurAction.set(null);
    this.aModifier.set(reservation);
  }

  protected fermer(): void {
    if (this.enCours()) return;
    this.aAnnuler.set(null);
    this.aModifier.set(null);
  }

  protected confirmerAnnulation(): void {
    const reservation = this.aAnnuler();
    if (!reservation || this.enCours()) return;
    const requete =
      reservation.type === 'covoiturage'
        ? this.covoiturageApi.annuler(reservation.id)
        : this.vehiculeApi.annuler(reservation.id);
    this.executer(requete, 'Réservation annulée.');
  }

  protected enregistrer(dates: ModifierReservationVehiculeRequest): void {
    const reservation = this.aModifier();
    if (!reservation || this.enCours()) return;
    this.executer(this.vehiculeApi.modifier(reservation.id, dates), 'Réservation modifiée.');
  }

  private executer(requete: Observable<unknown>, message: string): void {
    this.enCours.set(true);
    this.erreurAction.set(null);
    requete
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.enCours.set(false)),
      )
      .subscribe({
        next: () => {
          this.aAnnuler.set(null);
          this.aModifier.set(null);
          this.notifications.succes(message);
          // Relire les statuts et les conséquences de l'action, calculés uniquement par le back.
          this.covoiturages.reload();
          this.vehicules.reload();
        },
        error: (erreur: unknown) => {
          this.erreurAction.set(
            erreur instanceof ApiError && [400, 404, 409].includes(erreur.status)
              ? erreur.message
              : 'L’action n’a pas abouti. Vous pouvez réessayer.',
          );
        },
      });
  }
}
